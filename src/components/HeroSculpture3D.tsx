import { watchVisibility } from '../lib/visibility.ts';
import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

function createShieldShape(scale: number): THREE.Shape {
  const s = new THREE.Shape();
  s.moveTo(0, 1.85 * scale);
  s.bezierCurveTo(0.85 * scale, 1.55 * scale, 1.48 * scale, 1.38 * scale, 1.5 * scale, 1.35 * scale);
  s.bezierCurveTo(1.52 * scale, 0.2 * scale, 1.15 * scale, -0.95 * scale, 0, -1.92 * scale);
  s.bezierCurveTo(-1.15 * scale, -0.95 * scale, -1.52 * scale, 0.2 * scale, -1.5 * scale, 1.35 * scale);
  s.bezierCurveTo(-1.48 * scale, 1.38 * scale, -0.85 * scale, 1.55 * scale, 0, 1.85 * scale);
  return s;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(128, 128, 12, 128, 128, 120);
    grad.addColorStop(0, 'rgba(3, 6, 14, 0.72)');
    grad.addColorStop(0.55, 'rgba(5, 10, 22, 0.28)');
    grad.addColorStop(1, 'rgba(8, 16, 32, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createBrushedGoldBump(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 2) {
      const shade = 112 + Math.floor(Math.sin(y * 0.7) * 14 + Math.random() * 18);
      ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
      ctx.fillRect(0, y, 256, 1);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  return tex;
}

function StaticShieldFallback() {
  return (
    <div className="relative flex h-full w-full items-center justify-center">
      <svg
        viewBox="0 0 360 360"
        className="h-72 w-72 sm:h-80 sm:w-80 lg:h-96 lg:w-96"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="goldStroke" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#DFC48C" />
            <stop offset="50%" stopColor="#C9A96E" />
            <stop offset="100%" stopColor="#8A6C39" />
          </linearGradient>
          <linearGradient id="navyCore" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#14284D" />
            <stop offset="100%" stopColor="#081020" />
          </linearGradient>
        </defs>
        <circle cx="180" cy="180" r="148" fill="none" stroke="url(#goldStroke)" strokeWidth="0.9" opacity="0.45" />
        <ellipse
          cx="180"
          cy="180"
          rx="132"
          ry="58"
          transform="rotate(-24 180 180)"
          fill="none"
          stroke="url(#goldStroke)"
          strokeWidth="1.2"
          opacity="0.55"
        />
        <path
          d="M180 62 C228 80 264 90 268 92 C270 176 244 252 180 302 C116 252 90 176 92 92 C96 90 132 80 180 62 Z"
          fill="url(#navyCore)"
          stroke="url(#goldStroke)"
          strokeWidth="3"
        />
        <path
          d="M180 86 C214 98 240 105 244 107 C245 170 226 226 180 266 C134 226 115 170 116 107 C120 105 146 98 180 86 Z"
          fill="none"
          stroke="url(#goldStroke)"
          strokeWidth="1"
          opacity="0.65"
        />
        <polygon points="180,144 202,180 180,216 158,180" fill="#C9A96E" opacity="0.88" />
        <line x1="180" y1="86" x2="180" y2="266" stroke="url(#goldStroke)" strokeWidth="0.8" opacity="0.4" />
      </svg>
    </div>
  );
}

export function HeroSculpture3D() {
  const mountRef = useRef<HTMLDivElement>(null);
  const [fallback, setFallback] = useState(false);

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
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setClearColor(0x000000, 0);

    const width = Math.max(container.clientWidth, 300);
    const height = Math.max(container.clientHeight, 300);
    renderer.setSize(width, height);
    container.appendChild(renderer.domElement);
    const view = watchVisibility(container);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x081020, 0.035);

    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 60);
    camera.position.set(0, 0.3, 8.6);
    camera.lookAt(0, 0, 0);

    // Procedural Studio Environment Map
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmremGenerator.dispose();

    // 3-Point Warm/Cool Studio Rig
    const hemi = new THREE.HemisphereLight(0xaec6f0, 0x162033, 1.05);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xffe9c2, 2.7);
    keyLight.position.set(5, 6.5, 6.5);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 1;
      keyLight.shadow.camera.far = 20;
      keyLight.shadow.camera.left = -4;
      keyLight.shadow.camera.right = 4;
      keyLight.shadow.camera.top = 4;
      keyLight.shadow.camera.bottom = -4;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xd9b879, 1.85);
    rimLight.position.set(-5.5, 2.2, -4.5);
    scene.add(rimLight);

    const accentPoint = new THREE.PointLight(0x5282cc, 1.6, 18, 2);
    accentPoint.position.set(0, -1.8, 3.8);
    scene.add(accentPoint);

    // Materials (varied roughness & metalness)
    const goldBump = createBrushedGoldBump();
    const brushedGold = new THREE.MeshPhysicalMaterial({
      color: 0xd1b173,
      metalness: 0.94,
      roughness: 0.24,
      bumpMap: goldBump,
      bumpScale: 0.008,
      anisotropy: 0.75,
      anisotropyRotation: Math.PI / 2,
      clearcoat: 0.25,
    });

    const satinBrass = new THREE.MeshStandardMaterial({
      color: 0xb99758,
      metalness: 0.88,
      roughness: 0.42,
    });

    const midnightSapphire = new THREE.MeshPhysicalMaterial({
      color: 0x0c1b36,
      metalness: 0.32,
      roughness: 0.22,
      clearcoat: 1.0,
      clearcoatRoughness: 0.1,
    });

    const deepSlateBack = new THREE.MeshStandardMaterial({
      color: 0x0a1324,
      metalness: 0.45,
      roughness: 0.62,
    });

    const opticalCrystal = new THREE.MeshPhysicalMaterial({
      color: 0xe8d3a2,
      metalness: 0.25,
      roughness: 0.08,
      clearcoat: 1.0,
      transmission: isSoftwareGl ? 0 : 0.45,
      transparent: true,
      opacity: isSoftwareGl ? 0.85 : 1.0,
      ior: 1.75,
      thickness: 0.9,
    });

    const ringGlassMat = new THREE.MeshPhysicalMaterial({
      color: 0x2c5294,
      metalness: 0.2,
      roughness: 0.15,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    });

    // Composite Multi-Part Sovereign Sculpture
    const heroGroup = new THREE.Group();
    scene.add(heroGroup);

    // 1. Outer Bevelled Champagne Gold Shield Frame
    const outerShape = createShieldShape(0.86);
    const innerHole = new THREE.Path();
    const holePts = createShieldShape(0.76).getPoints(48);
    innerHole.setFromPoints(holePts);
    outerShape.holes.push(innerHole);

    const frameGeo = new THREE.ExtrudeGeometry(outerShape, {
      depth: 0.22,
      bevelEnabled: true,
      bevelThickness: 0.05,
      bevelSize: 0.04,
      bevelSegments: 4,
      curveSegments: 32,
    });
    frameGeo.center();
    const shieldFrame = new THREE.Mesh(frameGeo, brushedGold);
    shieldFrame.castShadow = !isSoftwareGl;
    shieldFrame.receiveShadow = !isSoftwareGl;
    heroGroup.add(shieldFrame);

    // 2. Recessed Midnight Sapphire Core Plate
    const coreGeo = new THREE.ExtrudeGeometry(createShieldShape(0.77), {
      depth: 0.12,
      bevelEnabled: true,
      bevelThickness: 0.025,
      bevelSize: 0.02,
      bevelSegments: 3,
      curveSegments: 28,
    });
    coreGeo.center();
    const corePlate = new THREE.Mesh(coreGeo, midnightSapphire);
    corePlate.position.z = -0.02;
    corePlate.receiveShadow = !isSoftwareGl;
    heroGroup.add(corePlate);

    // 3. Structural Backing Collar
    const backGeo = new THREE.ExtrudeGeometry(createShieldShape(0.66), {
      depth: 0.08,
      bevelEnabled: true,
      bevelThickness: 0.02,
      bevelSize: 0.02,
      bevelSegments: 2,
      curveSegments: 20,
    });
    backGeo.center();
    const backPlate = new THREE.Mesh(backGeo, deepSlateBack);
    backPlate.position.z = -0.15;
    heroGroup.add(backPlate);

    // 4. Inner Precision Keyline Moulding
    const innerLinePts = createShieldShape(0.62).getPoints(64).map((p) => new THREE.Vector3(p.x, p.y, 0.09));
    const innerLineCurve = new THREE.CatmullRomCurve3(innerLinePts, true);
    const innerLineGeo = new THREE.TubeGeometry(innerLineCurve, 72, 0.014, 8, true);
    const innerLine = new THREE.Mesh(innerLineGeo, satinBrass);
    heroGroup.add(innerLine);

    // 5. Vertical Architectural Spine & Keystone Crossbars
    const spineGeo = new THREE.BoxGeometry(0.036, 2.32, 0.05);
    const spine = new THREE.Mesh(spineGeo, brushedGold);
    spine.position.z = 0.09;
    heroGroup.add(spine);

    const crossbarGeo = new THREE.BoxGeometry(1.42, 0.028, 0.045);
    const crossbar = new THREE.Mesh(crossbarGeo, satinBrass);
    crossbar.position.set(0, 0.2, 0.085);
    heroGroup.add(crossbar);

    // 6. Central Faceted Crystal Emblem & Bezel Seat
    const bezelGeo = new THREE.TorusGeometry(0.36, 0.026, 16, 48);
    const bezel = new THREE.Mesh(bezelGeo, brushedGold);
    bezel.position.set(0, 0.2, 0.13);
    heroGroup.add(bezel);

    const emblemGeo = new THREE.OctahedronGeometry(0.28, 0);
    const emblem = new THREE.Mesh(emblemGeo, opticalCrystal);
    emblem.scale.set(0.88, 1.25, 0.55);
    emblem.position.set(0, 0.2, 0.19);
    heroGroup.add(emblem);

    // 7. Outer Orbital Horological Ring (Gold)
    const outerRingGroup = new THREE.Group();
    const outerRingGeo = new THREE.TorusGeometry(2.38, 0.028, 20, 96);
    const outerRing = new THREE.Mesh(outerRingGeo, brushedGold);
    outerRingGroup.add(outerRing);

    // Instanced subtle degree ticks around the outer orbital ring
    const tickCount = 36;
    const tickGeo = new THREE.BoxGeometry(0.018, 0.09, 0.03);
    const ticks = new THREE.InstancedMesh(tickGeo, satinBrass, tickCount);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < tickCount; i++) {
      const angle = (i / tickCount) * Math.PI * 2;
      const major = i % 3 === 0;
      dummy.position.set(Math.cos(angle) * 2.38, Math.sin(angle) * 2.38, 0);
      dummy.rotation.set(0, 0, angle + Math.PI / 2);
      dummy.scale.set(major ? 1.4 : 0.85, major ? 1.55 : 0.85, 1);
      dummy.updateMatrix();
      ticks.setMatrixAt(i, dummy.matrix);
    }
    ticks.instanceMatrix.needsUpdate = true;
    ticks.computeBoundingSphere();
    outerRingGroup.add(ticks);

    outerRingGroup.rotation.set(1.12, -0.35, 0.12);
    heroGroup.add(outerRingGroup);

    // 8. Secondary Sapphire Optical Ring
    const sapRingGroup = new THREE.Group();
    const sapRingGeo = new THREE.TorusGeometry(1.98, 0.055, 16, 84);
    const sapRing = new THREE.Mesh(sapRingGeo, ringGlassMat);
    sapRing.renderOrder = 2;
    sapRingGroup.add(sapRing);

    const fineRimGeo = new THREE.TorusGeometry(1.98, 0.009, 12, 96);
    const fineRim = new THREE.Mesh(fineRimGeo, brushedGold);
    sapRingGroup.add(fineRim);

    sapRingGroup.rotation.set(0.68, 0.62, -0.2);
    heroGroup.add(sapRingGroup);

    // 9. Small Orbital Node Spheres (Instanced Accent)
    const nodeGeo = new THREE.SphereGeometry(0.052, 16, 16);
    const nodeMesh = new THREE.InstancedMesh(nodeGeo, brushedGold, 3);
    [0, 2.094, 4.188].forEach((ang, idx) => {
      dummy.position.set(Math.cos(ang) * 1.98, Math.sin(ang) * 1.98, 0);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      nodeMesh.setMatrixAt(idx, dummy.matrix);
    });
    nodeMesh.instanceMatrix.needsUpdate = true;
    nodeMesh.computeBoundingSphere();
    sapRingGroup.add(nodeMesh);

    // 10. Grounded Soft Radial Contact Shadow Plane
    const shadowTex = createContactShadowTexture();
    const shadowGeo = new THREE.PlaneGeometry(5.6, 2.4);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.72,
    });
    const shadowPlane = new THREE.Mesh(shadowGeo, shadowMat);
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = -2.35;
    scene.add(shadowPlane);

    // Context loss safety
    const onContextLost = (e: Event) => {
      e.preventDefault();
      setFallback(true);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);

    // Pointer parallax state
    let pointerX = 0;
    let pointerY = 0;
    const onPointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      pointerX = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      pointerY = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    };
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    const onResize = () => {
      const w = Math.max(container.clientWidth, 260);
      const h = Math.max(container.clientHeight, 260);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      if (prefersReduced) {
        renderer.render(scene, camera);
      }
    };
    window.addEventListener('resize', onResize);

    // Animation loop with software WebGL afterDraw pacing
    let frameId = 0;
    let disposed = false;
    let lastTime = performance.now();
    let elapsed = 0;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 85);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 6);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 6);
    }

    function renderStep() {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min((now - lastTime) / 1000, 0.08);
      lastTime = now;
      if (!document.hidden && !prefersReduced) {
        elapsed += dt;
        const targetRotY = -0.22 + pointerX * 0.28 + Math.sin(elapsed * 0.35) * 0.14;
        const targetRotX = 0.05 + pointerY * 0.16 + Math.cos(elapsed * 0.28) * 0.04;
        heroGroup.rotation.y = THREE.MathUtils.damp(heroGroup.rotation.y, targetRotY, 3.2, dt);
        heroGroup.rotation.x = THREE.MathUtils.damp(heroGroup.rotation.x, targetRotX, 3.2, dt);
        heroGroup.position.y = Math.sin(elapsed * 0.85) * 0.09;

        outerRingGroup.rotation.z += dt * 0.07;
        sapRingGroup.rotation.z -= dt * 0.11;
        emblem.rotation.y += dt * 0.42;
      }
      if (view.isVisible()) renderer.render(scene, camera);

      if (prefersReduced) return;
      if (isSoftwareGl) {
        afterDraw(renderStep);
      } else {
        frameId = requestAnimationFrame(renderStep);
      }
    }

    renderStep();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);

      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const mesh = obj as THREE.Mesh;
          mesh.geometry.dispose();
          if (Array.isArray(mesh.material)) {
            mesh.material.forEach((m) => m.dispose());
          } else {
            mesh.material.dispose();
          }
        }
      });
      goldBump.dispose();
      shadowTex.dispose();
      envTex.dispose();
      view.stop();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  if (fallback) {
    return <StaticShieldFallback />;
  }

  return (
    <div
      ref={mountRef}
      className="relative h-full w-full min-h-[300px] sm:min-h-[380px] lg:min-h-[480px]"
      role="img"
      aria-label="Interactive sculptural emblem representing layered family protection"
    />
  );
}
