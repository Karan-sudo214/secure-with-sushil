import { watchVisibility } from '../lib/visibility.ts';
import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { CalculatorTabId } from '../shared/calculators.ts';

interface CalculatorScene3DProps {
  mode: CalculatorTabId;
  /** 0..1 ratio representing covered share / existing protection / payout ratio */
  primaryRatio: number;
  /** Optional 0..1 secondary value (e.g. policy count / 3 for comparison) */
  secondaryRatio?: number;
  caption?: string;
}

function createShieldShape(scale: number): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(0, 1.45 * scale);
  s.bezierCurveTo(0.7 * scale, 1.2 * scale, 1.2 * scale, 1.05 * scale, 1.22 * scale, 1.02 * scale);
  s.bezierCurveTo(1.24 * scale, 0.1 * scale, 0.9 * scale, -0.78 * scale, 0, -1.52 * scale);
  s.bezierCurveTo(-0.9 * scale, -0.78 * scale, -1.24 * scale, 0.1 * scale, -1.22 * scale, 1.02 * scale);
  s.bezierCurveTo(-1.2 * scale, 1.05 * scale, -0.7 * scale, 1.2 * scale, 0, 1.45 * scale);
  return s;
}

function StaticCalcFallback({ mode, primaryRatio }: { mode: CalculatorTabId; primaryRatio: number }) {
  const pct = Math.round(Math.min(1, Math.max(0, primaryRatio)) * 100);
  const dash = 2 * Math.PI * 52;
  const offset = dash * (1 - Math.min(1, Math.max(0, primaryRatio)));
  return (
    <div className="flex h-full w-full items-center justify-center">
      <svg viewBox="0 0 160 160" className="h-44 w-44" aria-hidden="true">
        <circle cx="80" cy="80" r="52" fill="none" stroke="rgba(201,169,110,0.22)" strokeWidth="8" />
        <circle
          cx="80"
          cy="80"
          r="52"
          fill="none"
          stroke={mode === 'mediclaim' || mode === 'claim' ? '#38bdf8' : '#C9A96E'}
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={dash}
          strokeDashoffset={offset}
          transform="rotate(-90 80 80)"
        />
        <text
          x="80"
          y="78"
          textAnchor="middle"
          fill="#FAF8F4"
          fontSize="24"
          fontFamily="Playfair Display, serif"
        >
          {pct}%
        </text>
        <text x="80" y="96" textAnchor="middle" fill="#DFC48C" fontSize="9">
          {mode.toUpperCase()}
        </text>
      </svg>
    </div>
  );
}

export function CalculatorScene3D({
  mode,
  primaryRatio,
  secondaryRatio = 0.66,
  caption,
}: CalculatorScene3DProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const [fallback, setFallback] = useState(false);

  // Live prop ref so slider updates smoothly drive animation without recreating WebGL context
  const stateRef = useRef({ mode, primaryRatio, secondaryRatio });
  stateRef.current = {
    mode,
    primaryRatio: Math.min(1, Math.max(0, Number.isFinite(primaryRatio) ? primaryRatio : 0)),
    secondaryRatio: Math.min(1, Math.max(0, Number.isFinite(secondaryRatio) ? secondaryRatio : 0.66)),
  };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let isSoftwareGl = false;
    try {
      const probe = document.createElement('canvas');
      const gl = probe.getContext('webgl2') || probe.getContext('webgl');
      if (!gl) {
        setFallback(true);
        return;
      }
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param) || '');
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    } catch {
      setFallback(true);
      return;
    }

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setFallback(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setClearColor(0x000000, 0);

    const w = Math.max(container.clientWidth, 240);
    const h = Math.max(container.clientHeight, 220);
    renderer.setSize(w, h);
    container.appendChild(renderer.domElement);
    const view = watchVisibility(container);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, w / h, 0.1, 40);
    camera.position.set(0, 0.25, 6.2);
    camera.lookAt(0, 0, 0);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    // Lighting
    scene.add(new THREE.HemisphereLight(0xaec8f5, 0x0b162c, 1.05));
    const key = new THREE.DirectionalLight(0xffe9c2, 2.5);
    key.position.set(4, 5, 5);
    scene.add(key);
    const rim = new THREE.DirectionalLight(0x60a5fa, 1.6);
    rim.position.set(-4.5, 2, -3.5);
    scene.add(rim);

    // Shared brand materials
    const goldMat = new THREE.MeshPhysicalMaterial({
      color: 0xd4b477,
      metalness: 0.92,
      roughness: 0.24,
      clearcoat: 0.3,
    });
    const royalBlueMat = new THREE.MeshPhysicalMaterial({
      color: 0x1e40af,
      metalness: 0.35,
      roughness: 0.22,
      clearcoat: 0.85,
    });
    const navyGlassMat = new THREE.MeshPhysicalMaterial({
      color: 0x0f2550,
      metalness: 0.25,
      roughness: 0.15,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.88,
    });
    const emeraldMat = new THREE.MeshStandardMaterial({
      color: 0x10b981,
      metalness: 0.35,
      roughness: 0.28,
      emissive: 0x064e3b,
      emissiveIntensity: 0.35,
    });
    const amberMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      metalness: 0.3,
      roughness: 0.32,
      emissive: 0x78350f,
      emissiveIntensity: 0.25,
    });
    const pearlMat = new THREE.MeshPhysicalMaterial({
      color: 0xeef2f7,
      metalness: 0.1,
      roughness: 0.25,
      clearcoat: 0.6,
    });

    const root = new THREE.Group();
    scene.add(root);

    // --- GROUP 1: MEDICLAIM (3D Floating Medical Cross + Orbital Meter Ring) ---
    const mediclaimGroup = new THREE.Group();
    const crossH = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.56, 0.32), pearlMat);
    const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.56, 1.75, 0.32), pearlMat);
    const crossRim = new THREE.Mesh(new THREE.TorusGeometry(1.48, 0.045, 16, 72), goldMat);
    const coveredArc = new THREE.Mesh(new THREE.TorusGeometry(1.24, 0.085, 16, 72), emeraldMat);
    const uncoveredRing = new THREE.Mesh(new THREE.TorusGeometry(1.24, 0.04, 12, 72), amberMat);
    uncoveredRing.position.z = -0.08;
    const crossCore = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.32, 0.4), royalBlueMat);
    mediclaimGroup.add(crossH, crossV, crossCore, crossRim, coveredArc, uncoveredRing);
    root.add(mediclaimGroup);

    // --- GROUP 2: HEALTH COVERAGE (3D Shield + Concentric Protection Rings) ---
    const healthGroup = new THREE.Group();
    const shieldGeo = new THREE.ExtrudeGeometry(createShieldShape(0.82), {
      depth: 0.22,
      bevelEnabled: true,
      bevelThickness: 0.045,
      bevelSize: 0.035,
      bevelSegments: 3,
      curveSegments: 24,
    });
    shieldGeo.center();
    const shieldMesh = new THREE.Mesh(shieldGeo, royalBlueMat);
    const shieldHalo1 = new THREE.Mesh(new THREE.TorusGeometry(1.55, 0.035, 14, 72), goldMat);
    const shieldHalo2 = new THREE.Mesh(new THREE.TorusGeometry(1.88, 0.02, 12, 72), emeraldMat);
    shieldHalo1.rotation.x = 0.65;
    shieldHalo2.rotation.set(-0.5, 0.4, 0);
    healthGroup.add(shieldMesh, shieldHalo1, shieldHalo2);
    root.add(healthGroup);

    // --- GROUP 3: LIFE NEEDS (Layered Vault Pillars: Obligations, Existing, Gap) ---
    const lifeGroup = new THREE.Group();
    const basePlate = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.12, 1.35), goldMat);
    basePlate.position.y = -1.05;
    const pillarNeed = new THREE.Mesh(new THREE.BoxGeometry(0.58, 1.0, 0.58), royalBlueMat);
    pillarNeed.position.set(-0.85, -0.5, 0);
    const pillarExisting = new THREE.Mesh(new THREE.BoxGeometry(0.58, 1.0, 0.58), emeraldMat);
    pillarExisting.position.set(0, -0.5, 0);
    const pillarGap = new THREE.Mesh(new THREE.BoxGeometry(0.58, 1.0, 0.58), amberMat);
    pillarGap.position.set(0.85, -0.5, 0);
    const lifeOrbit = new THREE.Mesh(new THREE.TorusGeometry(1.72, 0.025, 12, 72), goldMat);
    lifeOrbit.rotation.x = Math.PI / 2;
    lifeOrbit.position.y = -1.02;
    lifeGroup.add(basePlate, pillarNeed, pillarExisting, pillarGap, lifeOrbit);
    root.add(lifeGroup);

    // --- GROUP 4: POLICY COMPARISON (3 Sleek Floating Glass Folios) ---
    const compareGroup = new THREE.Group();
    const folioGeo = new THREE.BoxGeometry(1.05, 1.48, 0.06);
    const folioTrimGeo = new THREE.BoxGeometry(0.82, 0.04, 0.07);
    const folios: THREE.Group[] = [];
    [-0.95, 0, 0.95].forEach((x, idx) => {
      const f = new THREE.Group();
      const plate = new THREE.Mesh(folioGeo, idx === 1 ? royalBlueMat : navyGlassMat);
      const bar1 = new THREE.Mesh(folioTrimGeo, goldMat);
      bar1.position.set(0, 0.42, 0.01);
      const bar2 = new THREE.Mesh(folioTrimGeo, pearlMat);
      bar2.scale.x = 0.72;
      bar2.position.set(-0.08, 0.12, 0.01);
      const bar3 = new THREE.Mesh(folioTrimGeo, pearlMat);
      bar3.scale.x = 0.9;
      bar3.position.set(0, -0.14, 0.01);
      const bar4 = new THREE.Mesh(folioTrimGeo, idx === 1 ? emeraldMat : goldMat);
      bar4.scale.x = 0.6;
      bar4.position.set(-0.12, -0.4, 0.01);
      f.add(plate, bar1, bar2, bar3, bar4);
      f.position.set(x, idx === 1 ? 0.12 : -0.05, idx === 1 ? 0.25 : -0.1);
      f.rotation.y = idx === 0 ? 0.28 : idx === 2 ? -0.28 : 0;
      folios.push(f);
      compareGroup.add(f);
    });
    root.add(compareGroup);

    // --- GROUP 5: CLAIM ESTIMATOR (Document Slab + Transforming Payable/OOP Prisms) ---
    const claimGroup = new THREE.Group();
    const docSlab = new THREE.Mesh(new THREE.BoxGeometry(1.55, 1.95, 0.08), pearlMat);
    docSlab.position.set(-0.45, 0, -0.28);
    docSlab.rotation.y = 0.22;
    const docBand = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.2, 0.1), goldMat);
    docBand.position.set(-0.45, 0.65, -0.24);
    docBand.rotation.y = 0.22;
    const claimPayable = new THREE.Mesh(new THREE.BoxGeometry(0.62, 1.0, 0.45), emeraldMat);
    claimPayable.position.set(0.62, -0.4, 0.25);
    const claimOop = new THREE.Mesh(new THREE.BoxGeometry(0.62, 1.0, 0.45), amberMat);
    claimOop.position.set(0.62, 0.4, 0.25);
    claimGroup.add(docSlab, docBand, claimPayable, claimOop);
    root.add(claimGroup);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setFallback(true);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);

    const onResize = () => {
      const nw = Math.max(container.clientWidth, 240);
      const nh = Math.max(container.clientHeight, 220);
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
      if (prefersReduced) renderer.render(scene, camera);
    };
    window.addEventListener('resize', onResize);

    let frameId = 0;
    let disposed = false;
    let last = performance.now();
    let elapsed = 0;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 90);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const st = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (st === gl.UNSIGNALED) frameId = window.setTimeout(poll, 6);
        else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 85);
        }
      };
      frameId = window.setTimeout(poll, 6);
    }

    function step() {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min((now - last) / 1000, 0.08);
      last = now;
      const { mode: activeMode, primaryRatio: p, secondaryRatio: s } = stateRef.current;

      mediclaimGroup.visible = activeMode === 'mediclaim';
      healthGroup.visible = activeMode === 'health';
      lifeGroup.visible = activeMode === 'life';
      compareGroup.visible = activeMode === 'compare';
      claimGroup.visible = activeMode === 'claim';

      if (!document.hidden && !prefersReduced) {
        elapsed += dt;
        root.position.y = Math.sin(elapsed * 1.1) * 0.07;

        if (activeMode === 'mediclaim') {
          mediclaimGroup.rotation.y = Math.sin(elapsed * 0.55) * 0.4;
          crossRim.rotation.z += dt * 0.25;
          const arcScale = 0.65 + p * 0.42;
          coveredArc.scale.setScalar(THREE.MathUtils.damp(coveredArc.scale.x, arcScale, 5, dt));
          uncoveredRing.scale.setScalar(
            THREE.MathUtils.damp(uncoveredRing.scale.x, 1.12 - p * 0.28, 5, dt),
          );
        } else if (activeMode === 'health') {
          healthGroup.rotation.y = Math.sin(elapsed * 0.45) * 0.35;
          shieldHalo1.rotation.z += dt * 0.22;
          shieldHalo2.rotation.z -= dt * (0.18 + p * 0.28);
          const hScale = 0.72 + p * 0.35;
          shieldHalo2.scale.setScalar(THREE.MathUtils.damp(shieldHalo2.scale.x, hScale, 5, dt));
        } else if (activeMode === 'life') {
          lifeGroup.rotation.y = -0.25 + Math.sin(elapsed * 0.35) * 0.2;
          const needH = 1.95;
          const existH = Math.max(0.18, p * 1.95);
          const gapH = Math.max(0.12, (1 - p) * 1.95);
          pillarNeed.scale.y = THREE.MathUtils.damp(pillarNeed.scale.y, needH, 5, dt);
          pillarNeed.position.y = -0.98 + pillarNeed.scale.y / 2;
          pillarExisting.scale.y = THREE.MathUtils.damp(pillarExisting.scale.y, existH, 5, dt);
          pillarExisting.position.y = -0.98 + pillarExisting.scale.y / 2;
          pillarGap.scale.y = THREE.MathUtils.damp(pillarGap.scale.y, gapH, 5, dt);
          pillarGap.position.y = -0.98 + pillarGap.scale.y / 2;
        } else if (activeMode === 'compare') {
          compareGroup.rotation.y = Math.sin(elapsed * 0.4) * 0.18;
          const count = Math.max(1, Math.round(s * 3));
          folios.forEach((f, idx) => {
            f.visible = idx < count;
            f.position.y = (idx === 1 ? 0.12 : -0.05) + Math.sin(elapsed * 1.2 + idx * 0.9) * 0.05;
          });
        } else if (activeMode === 'claim') {
          claimGroup.rotation.y = Math.sin(elapsed * 0.4) * 0.22;
          const payH = Math.max(0.2, p * 1.55);
          const oopH = Math.max(0.18, (1 - p) * 1.55);
          claimPayable.scale.y = THREE.MathUtils.damp(claimPayable.scale.y, payH, 5, dt);
          claimPayable.position.y = -0.82 + claimPayable.scale.y / 2;
          claimOop.scale.y = THREE.MathUtils.damp(claimOop.scale.y, oopH, 5, dt);
          claimOop.position.y = claimPayable.position.y + claimPayable.scale.y / 2 + 0.08 + claimOop.scale.y / 2;
        }
      }

      if (view.isVisible()) renderer.render(scene, camera);
      if (prefersReduced) return;
      if (isSoftwareGl) afterDraw(step);
      else frameId = requestAnimationFrame(step);
    }

    step();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          m.geometry.dispose();
          if (Array.isArray(m.material)) m.material.forEach((mat) => mat.dispose());
          else m.material.dispose();
        }
      });
      envTex.dispose();
      view.stop();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) container.removeChild(renderer.domElement);
    };
  }, []);

  return (
    <div className="relative flex h-60 w-full flex-col items-center justify-center rounded-xl border border-[#C9A96E]/25 bg-gradient-to-br from-[#0A162D] via-[#0E2046] to-[#081020] sm:h-64">
      {fallback ? (
        <StaticCalcFallback mode={mode} primaryRatio={primaryRatio} />
      ) : (
        <div
          ref={mountRef}
          className="h-full w-full"
          aria-label={`Interactive 3D visual for ${mode} calculation`}
        />
      )}
      {caption && (
        <div className="pointer-events-none absolute inset-x-0 bottom-2.5 px-4 text-center text-[11px] tracking-wide text-[#DFC48C]/90">
          {caption}
        </div>
      )}
    </div>
  );
}
