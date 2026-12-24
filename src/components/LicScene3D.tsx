import { watchVisibility } from '../lib/visibility.ts';
import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export type LicSceneMode = 'catalogue' | 'finder' | 'calculator' | 'compare';

interface LicScene3DProps {
  mode: LicSceneMode;
  /** 0..1 ratio to drive animated bar/ring scaling */
  metricRatio?: number;
  /** Count of selected items (e.g. policies compared 1..3) */
  count?: number;
  caption?: string;
}

function createShieldGeometry(scale: number): THREE.ExtrudeGeometry {
  const s = new THREE.Shape();
  s.moveTo(0, 1.35 * scale);
  s.bezierCurveTo(0.65 * scale, 1.12 * scale, 1.12 * scale, 0.96 * scale, 1.14 * scale, 0.92 * scale);
  s.bezierCurveTo(1.16 * scale, 0.08 * scale, 0.85 * scale, -0.72 * scale, 0, -1.4 * scale);
  s.bezierCurveTo(-0.85 * scale, -0.72 * scale, -1.16 * scale, 0.08 * scale, -1.14 * scale, 0.92 * scale);
  s.bezierCurveTo(-1.12 * scale, 0.96 * scale, -0.65 * scale, 1.12 * scale, 0, 1.35 * scale);
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.24 * scale,
    bevelEnabled: true,
    bevelSegments: 3,
    bevelThickness: 0.05 * scale,
    bevelSize: 0.05 * scale,
  });
  geo.center();
  return geo;
}

function StaticLicFallback({ mode, count }: { mode: LicSceneMode; count: number }) {
  return (
    <div className="flex h-full w-full items-center justify-center">
      <svg viewBox="0 0 180 140" className="h-36 w-48" aria-hidden="true">
        {mode === 'compare' ? (
          <>
            {[0, 1, 2].map((idx) => (
              <rect
                key={idx}
                x={36 + idx * 40}
                y={idx === 1 ? 26 : idx === 2 ? 42 : 34}
                width="28"
                height={idx === 1 ? 88 : idx === 2 ? 72 : 80}
                rx="6"
                fill={idx < count ? 'rgba(201,169,110,0.45)' : 'rgba(255,255,255,0.1)'}
                stroke="#DFC48C"
                strokeWidth="1.5"
              />
            ))}
          </>
        ) : mode === 'calculator' ? (
          <>
            {[0, 1, 2, 3, 4].map((idx) => (
              <rect
                key={idx}
                x={30 + idx * 26}
                y={96 - idx * 14}
                width="16"
                height={20 + idx * 14}
                rx="3"
                fill={idx >= 3 ? '#C9A96E' : '#1E40AF'}
                opacity={0.85}
              />
            ))}
          </>
        ) : (
          <>
            <path
              d="M90 18 L128 32 V72 C128 96 110 112 90 122 C70 112 52 96 52 72 V32 Z"
              fill="rgba(30,64,175,0.28)"
              stroke="#C9A96E"
              strokeWidth="2.5"
            />
            <rect x="74" y="54" width="32" height="4" rx="2" fill="#DFC48C" />
            <rect x="74" y="66" width="24" height="3" rx="1.5" fill="rgba(255,255,255,0.65)" />
            <rect x="74" y="76" width="28" height="3" rx="1.5" fill="rgba(255,255,255,0.45)" />
          </>
        )}
      </svg>
    </div>
  );
}

export function LicScene3D({
  mode,
  metricRatio = 0.65,
  count = 3,
  caption,
}: LicScene3DProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const [fallback, setFallback] = useState(false);

  const stateRef = useRef({ mode, metricRatio, count });
  stateRef.current = {
    mode,
    metricRatio: Math.min(1, Math.max(0.15, Number.isFinite(metricRatio) ? metricRatio : 0.65)),
    count: Math.min(3, Math.max(1, count)),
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
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(container.clientWidth || 320, container.clientHeight || 220);
    container.appendChild(renderer.domElement);
    const view = watchVisibility(container);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      34,
      (container.clientWidth || 320) / (container.clientHeight || 220),
      0.1,
      40,
    );
    camera.position.set(0, 0.35, 6.2);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;

    scene.add(new THREE.AmbientLight(0xd9e4ff, 0.6));
    const keyLight = new THREE.DirectionalLight(0xffe9bf, 2.2);
    keyLight.position.set(4, 5, 4);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x3b82f6, 1.8);
    rimLight.position.set(-4, 2, -2);
    scene.add(rimLight);

    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xc9a96e,
      metalness: 0.85,
      roughness: 0.24,
    });
    const navyGlassMat = new THREE.MeshPhysicalMaterial({
      color: 0x16326b,
      metalness: 0.25,
      roughness: 0.2,
      transmission: 0.42,
      thickness: 0.5,
      transparent: true,
      opacity: 0.9,
    });
    const emeraldMat = new THREE.MeshStandardMaterial({
      color: 0x10b981,
      metalness: 0.55,
      roughness: 0.3,
    });
    const slateMat = new THREE.MeshStandardMaterial({
      color: 0x64748b,
      metalness: 0.5,
      roughness: 0.38,
    });

    const root = new THREE.Group();
    scene.add(root);

    // 1. Catalogue: Floating 3D policy card stack
    const catalogueGroup = new THREE.Group();
    const cardGeo = new THREE.BoxGeometry(1.75, 2.3, 0.08);
    const cardMeshes: THREE.Mesh[] = [];
    for (let i = 0; i < 3; i++) {
      const m = new THREE.Mesh(cardGeo, i === 1 ? goldMat : navyGlassMat);
      m.position.set((i - 1) * 0.92, (i === 1 ? 0.14 : -0.05), (i === 1 ? 0.25 : -0.25));
      m.rotation.y = (i - 1) * -0.24;
      const border = new THREE.Mesh(
        new THREE.BoxGeometry(1.78, 0.09, 0.1),
        goldMat,
      );
      border.position.y = 0.85;
      m.add(border);
      cardMeshes.push(m);
      catalogueGroup.add(m);
    }
    root.add(catalogueGroup);

    // 2. Finder: 3D protective shield + concentric rings
    const finderGroup = new THREE.Group();
    const shieldMesh = new THREE.Mesh(createShieldGeometry(1.05), navyGlassMat);
    const shieldTrim = new THREE.Mesh(new THREE.TorusGeometry(1.55, 0.035, 16, 64), goldMat);
    const shieldOuter = new THREE.Mesh(new THREE.TorusGeometry(1.9, 0.018, 12, 64), emeraldMat);
    shieldOuter.rotation.x = Math.PI * 0.32;
    finderGroup.add(shieldMesh, shieldTrim, shieldOuter);
    root.add(finderGroup);

    // 3. Calculator: Rising savings / income growth bars
    const calcGroup = new THREE.Group();
    const calcBars: THREE.Mesh[] = [];
    const barGeo = new THREE.BoxGeometry(0.42, 1, 0.42);
    for (let i = 0; i < 5; i++) {
      const bar = new THREE.Mesh(barGeo, i >= 3 ? goldMat : i === 2 ? emeraldMat : navyGlassMat);
      bar.position.x = (i - 2) * 0.72;
      calcBars.push(bar);
      calcGroup.add(bar);
    }
    const basePlate = new THREE.Mesh(new THREE.BoxGeometry(4.1, 0.08, 1.0), goldMat);
    basePlate.position.y = -1.05;
    calcGroup.add(basePlate);
    root.add(calcGroup);

    // 4. Compare: 3 floating comparison pillars
    const compareGroup = new THREE.Group();
    const comparePillars: THREE.Mesh[] = [];
    for (let i = 0; i < 3; i++) {
      const pillar = new THREE.Mesh(
        new THREE.BoxGeometry(0.76, 1.9, 0.56),
        i === 0 ? goldMat : i === 1 ? navyGlassMat : emeraldMat,
      );
      pillar.position.set((i - 1) * 1.25, 0, 0);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.09, 0.62), slateMat);
      cap.position.y = 0.99;
      pillar.add(cap);
      comparePillars.push(pillar);
      compareGroup.add(pillar);
    }
    root.add(compareGroup);

    let rafId = 0;
    let alive = true;
    let lastTime = performance.now();
    let elapsed = 0;

    const renderFrame = (now: number) => {
      if (!alive) return;
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      if (!prefersReduced) elapsed += dt;

      const { mode: curMode, metricRatio: ratio, count: selCount } = stateRef.current;

      catalogueGroup.visible = curMode === 'catalogue';
      finderGroup.visible = curMode === 'finder';
      calcGroup.visible = curMode === 'calculator';
      compareGroup.visible = curMode === 'compare';

      if (curMode === 'catalogue') {
        cardMeshes.forEach((m, idx) => {
          m.position.y =
            (idx === 1 ? 0.14 : -0.05) + Math.sin(elapsed * 1.2 + idx * 0.9) * 0.08;
        });
        root.rotation.y = Math.sin(elapsed * 0.45) * 0.25;
      } else if (curMode === 'finder') {
        shieldTrim.rotation.z = elapsed * 0.45;
        shieldOuter.rotation.y = -elapsed * 0.35;
        root.rotation.y = Math.sin(elapsed * 0.55) * 0.32;
      } else if (curMode === 'calculator') {
        calcBars.forEach((b, idx) => {
          const targetH = Math.max(0.35, (0.35 + idx * 0.38) * (0.55 + ratio * 0.75));
          b.scale.y += (targetH - b.scale.y) * 0.1;
          b.position.y = -1.0 + (b.scale.y * 0.5);
        });
        root.rotation.y = Math.sin(elapsed * 0.4) * 0.2;
      } else if (curMode === 'compare') {
        comparePillars.forEach((p, idx) => {
          p.visible = idx < selCount;
          p.position.y = Math.sin(elapsed * 1.1 + idx) * 0.08;
          p.rotation.y = elapsed * 0.25 + idx * 0.4;
        });
        root.rotation.y = Math.sin(elapsed * 0.3) * 0.15;
      }

      if (view.isVisible()) renderer.render(scene, camera);

      if (isSoftwareGl) {
        setTimeout(() => {
          if (alive) rafId = requestAnimationFrame(renderFrame);
        }, 120);
      } else {
        rafId = requestAnimationFrame(renderFrame);
      }
    };

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 320;
      const h = container.clientHeight || 220;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    const onLost = (e: Event) => {
      e.preventDefault();
      alive = false;
      setFallback(true);
    };
    renderer.domElement.addEventListener('webglcontextlost', onLost);

    rafId = requestAnimationFrame(renderFrame);

    return () => {
      alive = false;
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('webglcontextlost', onLost);
      envTex.dispose();
      pmrem.dispose();
      view.stop();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div className="relative overflow-hidden rounded-2xl border border-[#C9A96E]/30 bg-gradient-to-br from-[#060E1F] via-[#0B1C3D] to-[#081020]">
      <div className="h-[210px] w-full sm:h-[240px]">
        {fallback ? (
          <StaticLicFallback mode={mode} count={count} />
        ) : (
          <div ref={mountRef} className="h-full w-full" aria-hidden="true" />
        )}
      </div>
      {caption && (
        <div className="border-t border-white/10 bg-[#050B16]/75 px-4 py-2 text-center text-[11px] text-[#DFC48C]">
          {caption}
        </div>
      )}
    </div>
  );
}
