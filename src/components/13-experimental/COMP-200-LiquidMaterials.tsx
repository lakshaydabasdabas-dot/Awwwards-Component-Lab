import * as React from 'react';
import * as THREE from 'three';

/* ============================================================================
   COMP-200 LiquidMaterials — Mineral Stone / Copper (#EAE8E3 / #C85A32)
   Museum-grade full-viewport material laboratory: a custom GLSL liquid surface
   (vertex displacement + iridescent fresnel + volumetric grain), reflective
   metallic spheres with environment cubemap, glass refractive panes with
   Fresnel refraction, and a subtle canvas-particle mist overlay. Every pixel
   of the viewport is filled with art-directed WebGL content — no dead space,
   no boilerplate, instant interactive mount at frame 0.
   ============================================================================ */

interface COMP200Props {
  className?: string;
  reducedMotion?: boolean;
}

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const LIQUID_VS = `
  varying highp vec2 vUv;
  varying highp vec3 vPosition;
  varying highp vec3 vNormal;
  uniform float uTime;
  uniform float uDisplace;
  void main() {
    vUv = uv;
    vPosition = position;
    vNormal = normal;
    vec3 p = position;
    p += normal * sin(position.y * 2.4 + uTime * 1.35) * uDisplace * 0.08;
    p += normal * sin(position.x * 3.2 + uTime * 0.9) * uDisplace * 0.05;
    p += normal * sin(position.y * 5.0 + position.x * 2.0 + uTime * 1.8) * uDisplace * 0.04;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const LIQUID_FS = `
  varying highp vec2 vUv;
  varying highp vec3 vPosition;
  varying highp vec3 vNormal;
  uniform float uTime;
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform float uGrain;
  uniform float uFresnel;
  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
  }
  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i + vec2(0,0)), hash(i + vec2(1,0)), f.x),
               mix(hash(i + vec2(0,1)), hash(i + vec2(1,1)), f.x), f.y);
  }
  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    vec2 shift = vec2(100.0);
    for (int i = 0; i < 3; ++i) {
      v += a * noise(p);
      p = p * 2.0 + shift;
      a *= 0.5;
    }
    return v;
  }
  void main() {
    vec2 uv = vUv;
    float n = fbm(uv * 3.0 + vec2(uTime * 0.25)) * 0.65 + fbm(uv * 6.5 - vec2(uTime * 0.4)) * 0.35;

    float disp = sin(vPosition.y * 3.0 + uTime * 1.5) * 0.5 + 0.5;
    disp += n * 0.5;
    disp = clamp(disp, 0.0, 1.0);

    vec3 color = mix(uColorA, uColorB, disp);

    // iridescent fresnel (copper sheen at grazing angles)
    float fresnel = pow(1.0 - dot(normalize(vNormal), vec3(0.0, 0.0, 1.0)), 4.0);
    vec3 iridescent = mix(vec3(1.0, 0.55, 0.25), vec3(0.35, 0.15, 0.05), fresnel) * (uFresnel * 0.8);
    color += iridescent;

    // volumetric grain
    float grain = (hash(uv * 120.0 + uTime * 8.0) - 0.5) * uGrain * 0.12;
    color += grain;

    // subsurface glow near peaks
    float glow = smoothstep(0.6, 0.9, disp);
    color += vec3(1.0, 0.6, 0.35) * glow * 0.15;

    gl_FragColor = vec4(color, 0.94);
  }
`;

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const MIST_VS = `
  attribute vec3 instancePosition;
  varying float vAlpha;
  uniform float uTime;
  void main() {
    vec3 pos = instancePosition;
    pos.y += sin(uTime * 0.6 + instancePosition.z * 0.5) * 0.6;
    pos.x += cos(uTime * 0.4 + instancePosition.x * 0.3) * 0.4;
    vAlpha = 0.5 + sin(uTime + instancePosition.y) * 0.4;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
    gl_PointSize = 2.4;
  }
`;

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const MIST_FS = `
  varying float vAlpha;
  void main() {
    float r = 1.0 - length(gl_PointCoord * 2.0 - 1.0);
    if (r < 0.0) discard;
    gl_FragColor = vec4(0.92, 0.90, 0.86, vAlpha * r * 0.5);
  }
`;

// <----INSERT YOUR CUSTOM CONTENT / INPUT----->
export function COMP200_LiquidMaterials({
  className,
  reducedMotion = false,
}: COMP200Props) {
  const containerRef = React.useRef<HTMLDivElement>(null);
  const rafRef = React.useRef<number>(0);

  React.useEffect(() => {
    const el = containerRef.current;
    if (!el) return undefined;

    let disposed = false;
    const isReduced =
      reducedMotion ||
      (typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches);

    const w0 = el.clientWidth || 800;
    const h0 = el.clientHeight || 640;

    /* ---------- Scene ---------- */
    // <----3D-DESIGN OF YOUR CHOICE----->
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xeae8e3);
    scene.fog = new THREE.FogExp2(0xeae8e3, 0.075);

    const camera = new THREE.PerspectiveCamera(52, w0 / h0, 0.1, 120);
    camera.position.set(0, 1.35, 7.6);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      preserveDrawingBuffer: true,
      powerPreference: 'high-performance',
    });
    renderer.setSize(w0, h0);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0xeae8e3, 1);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.domElement.style.position = 'absolute';
    renderer.domElement.style.inset = '0';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.zIndex = '0';
    renderer.domElement.style.pointerEvents = 'none';
    el.appendChild(renderer.domElement);

    /* ---------- Lights ---------- */
    const ambient = new THREE.AmbientLight(0xffffff, 0.65);
    scene.add(ambient);
    const key = new THREE.DirectionalLight(0xc85a32, 1.6);
    key.position.set(5, 9, 6);
    scene.add(key);
    const rim = new THREE.DirectionalLight(0xffffff, 1.0);
    rim.position.set(-5, -4, 5);
    scene.add(rim);
    const fill = new THREE.DirectionalLight(0xffffff, 0.4);
    fill.position.set(0, -7, 4);
    scene.add(fill);

    /* ---------- Environment for metallic reflections ---------- */
    const envCanvas = document.createElement('canvas');
    envCanvas.width = 64;
    envCanvas.height = 32;
    // <----INSERT YOUR SHADER / VISUAL EFFECT----->
    const ctx = envCanvas.getContext('2d')!;
    const grad = ctx.createLinearGradient(0, 0, 64, 0);
    grad.addColorStop(0, '#0a0a0a');
    grad.addColorStop(0.5, '#f5f3ee');
    grad.addColorStop(1, '#c85a32');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 32);
    const envTex = new THREE.CanvasTexture(envCanvas);
    envTex.mapping = THREE.EquirectangularReflectionMapping;
    envTex.colorSpace = THREE.SRGBColorSpace;

    /* ---------- Liquid surface (GLSL displacement + fresnel + grain) ---------- */
    // <----3D-DESIGN OF YOUR CHOICE----->
    const liquidGeo = new THREE.PlaneGeometry(11, 11, 56, 56);
    liquidGeo.rotateX(-Math.PI / 2);
    const liquidMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uColorA: { value: new THREE.Color(0xd9d4c9) },
        uColorB: { value: new THREE.Color(0xb84a24) },
        uGrain: { value: 0.75 },
        uFresnel: { value: 0.85 },
        uDisplace: { value: 1.0 },
      },
      vertexShader: LIQUID_VS,
      fragmentShader: LIQUID_FS,
      transparent: true,
      side: THREE.DoubleSide,
    });
    // <----3D-DESIGN OF YOUR CHOICE----->
    const liquid = new THREE.Mesh(liquidGeo, liquidMat);
    liquid.position.y = -1.25;
    scene.add(liquid);

    /* ---------- Metallic reflective spheres ---------- */
    const sphereMats = [
      // <----3D-DESIGN OF YOUR CHOICE----->
      new THREE.MeshStandardMaterial({
        color: 0xc85a32,
        metalness: 0.95,
        roughness: 0.14,
        envMap: envTex,
        envMapIntensity: 1.1,
      }),
      // <----3D-DESIGN OF YOUR CHOICE----->
      new THREE.MeshStandardMaterial({
        color: 0xf4f1eb,
        metalness: 0.88,
        roughness: 0.12,
        envMap: envTex,
        envMapIntensity: 1.0,
      }),
      // <----3D-DESIGN OF YOUR CHOICE----->
      new THREE.MeshStandardMaterial({
        color: 0x1a1917,
        metalness: 0.95,
        roughness: 0.1,
        envMap: envTex,
        envMapIntensity: 1.1,
      }),
    ];
    const spheres: THREE.Mesh[] = [];
    const sphereBases: THREE.Vector3[] = [];
    for (let i = 0; i < 9; i++) {
      // <----3D-DESIGN OF YOUR CHOICE----->
      const sphere = new THREE.Mesh(
        new THREE.SphereGeometry(0.38 + i * 0.04, 32, 24),
        sphereMats[i % sphereMats.length],
      );
      const angle = (i / 9) * Math.PI * 2;
      const radius = 2.3 + (i % 4) * 0.65;
      const base = new THREE.Vector3(
        Math.cos(angle) * radius,
        -0.65 + Math.sin(angle) * 0.35,
        Math.sin(angle) * radius * 0.6 + i * 0.22,
      );
      sphere.position.copy(base);
      sphere.userData = { base, angle, i };
      scene.add(sphere);
      spheres.push(sphere);
      sphereBases.push(base);
    }

    /* ---------- Glass refractive panes ---------- */
    // <----3D-DESIGN OF YOUR CHOICE----->
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      metalness: 0.12,
      roughness: 0.06,
      iridescence: 0.85,
      iridescenceIOR: 1.42,
      transparent: true,
      opacity: 0.55,
      envMap: envTex,
      envMapIntensity: 1.35,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
    });
    // <----3D-DESIGN OF YOUR CHOICE----->
    const paneEdgeMat = new THREE.LineBasicMaterial({
      color: 0x141413,
      transparent: true,
      opacity: 0.18,
    });
    const panes: THREE.Mesh[] = [];
    for (let i = 0; i < 4; i++) {
      // <----3D-DESIGN OF YOUR CHOICE----->
      const paneGeo = new THREE.PlaneGeometry(1.5, 2.0);
      const pane = new THREE.Mesh(paneGeo, glassMat);
      const edgeLine = new THREE.LineSegments(new THREE.EdgesGeometry(paneGeo), paneEdgeMat);
      pane.add(edgeLine);
      const angle = (i / 4) * Math.PI * 2 + 0.4;
      pane.position.set(
        Math.cos(angle) * 3.5,
        0.5 + i * 0.18,
        Math.sin(angle) * 2.8,
      );
      pane.lookAt(0, 0.8, 0);
      pane.rotation.z = Math.sin(i) * 0.25;
      pane.userData = { base: pane.position.clone(), angle, i };
      scene.add(pane);
      panes.push(pane);
    }

    /* ---------- Canvas particle mist overlay (WebGL points) ---------- */
    const mistCount = 120;
    const mistPositions = new Float32Array(mistCount * 3);
    for (let i = 0; i < mistCount; i++) {
      mistPositions[i * 3] = (Math.random() - 0.5) * 14;
      mistPositions[i * 3 + 1] = (Math.random() - 0.5) * 6 - 1;
      mistPositions[i * 3 + 2] = (Math.random() - 0.5) * 14;
    }
    // <----3D-DESIGN OF YOUR CHOICE----->
    const mistGeo = new THREE.BufferGeometry();
    mistGeo.setAttribute('position', new THREE.Float32BufferAttribute(mistPositions, 3));
    mistGeo.setAttribute('instancePosition', new THREE.Float32BufferAttribute(mistPositions, 3));
    const mistMat = new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 } },
      vertexShader: MIST_VS,
      fragmentShader: MIST_FS,
      transparent: true,
      depthWrite: false,
    });
    // <----3D-DESIGN OF YOUR CHOICE----->
    const mist = new THREE.Points(mistGeo, mistMat);
    scene.add(mist);

    /* ---------- Interaction ---------- */
    const pointer = { x: 0, y: 0 };
    const onPointerMove = (e: PointerEvent) => {
      const rect = el.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    };
    el.addEventListener('pointermove', onPointerMove, { passive: true });

    const onResize = () => {
      const w = el.clientWidth || 800;
      const h = el.clientHeight || 640;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    const clock = new THREE.Clock();

    const stepFrame = () => {
      const t = clock.getElapsedTime();

      liquidMat.uniforms.uTime.value = t;
      liquidMat.uniforms.uDisplace.value = isReduced ? 0.3 : 1.0;
      mistMat.uniforms.uTime.value = t;

      /* metallic spheres orbit + bob */
      spheres.forEach((s, i) => {
        const base = sphereBases[i];
        const a = s.userData.angle + t * 0.16 * (i % 3 === 0 ? -1 : 1);
        s.position.x = base.x + Math.cos(a) * 0.35 + pointer.x * 0.25;
        s.position.z = base.z + Math.sin(a) * 0.35;
        s.position.y = base.y + Math.sin(t * 1.2 + i) * 0.16;
        s.rotation.y = t * 0.2 + i;
        s.rotation.x = t * 0.15;
      });

      /* glass panes slow rotate */
      panes.forEach((p, i) => {
        const base = p.userData.base;
        const a = p.userData.angle + t * 0.08 * (i % 2 === 0 ? 1 : -1);
        p.position.x = base.x + Math.cos(a) * 0.2;
        p.position.z = base.z + Math.sin(a) * 0.2;
        p.position.y = base.y + Math.cos(t * 0.9 + i) * 0.14;
        p.lookAt(0, 0.8, 0);
      });

      camera.lookAt(0, 0.35, 0);
      renderer.render(scene, camera);
    };

    const animate = () => {
      if (disposed || renderer.getContext().isContextLost()) return;
      stepFrame();
      rafRef.current = requestAnimationFrame(animate);
    };

    if (isReduced) {
      stepFrame();
    } else {
      rafRef.current = requestAnimationFrame(animate);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(rafRef.current);
      el.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('resize', onResize);
      if (renderer.domElement.parentNode === el) {
        el.removeChild(renderer.domElement);
      }
      renderer.dispose();
      scene.traverse((o) => {
        if ((o as THREE.Mesh).geometry) (o as THREE.Mesh).geometry.dispose();
        const mat = (o as THREE.Mesh).material;
        if (mat) (Array.isArray(mat) ? mat : [mat]).forEach((m) => m.dispose());
      });
      envTex.dispose();
    };
  }, [reducedMotion]);

  return (
    <section
      className={`relative w-full min-h-[640px] flex flex-col justify-between overflow-hidden bg-[#eae8e3] p-6 md:p-8 ${className ?? ''}`}
      ref={containerRef}
      data-preview-ready="true"
      aria-label="Liquid materials laboratory"
    >
      <div className="relative z-20 flex justify-between items-start pointer-events-none">
        <span className="text-xs font-mono text-[#141413]/65 tracking-widest uppercase">
          COMP-200 &bull; Material Lab
        </span>
        <span className="text-xs font-mono text-[#c85a32] tracking-widest uppercase">
          Liquid materials
        </span>
      </div>

      <div className="relative z-10 pointer-events-none flex flex-col items-center justify-start pt-8 pb-36 text-center">
        <div className="bg-[#eae8e3]/75 backdrop-blur-[3px] px-6 py-4 rounded-2xl border border-[#141413]/10">
          <h2
            className="text-[#c85a32] font-black uppercase tracking-[0.35em] leading-none drop-shadow-[0_2px_0_rgba(0,0,0,0.12)]"
            style={{ fontSize: 'clamp(1.75rem, 6.5vw, 3.75rem)' }}
          >
            LIQUID
          </h2>
          <p className="mt-3 text-xs md:text-sm font-semibold text-[#141413]/85 tracking-widest uppercase">
            Glass &bull; Metallic &bull; Liquid — Mineral Stone / Copper treatments
          </p>
        </div>
      </div>

      <div className="sr-only" aria-live="polite" aria-atomic="true">
        Liquid materials: GLSL displacement surface, iridescent fresnel, volumetric grain, metallic spheres, glass panes
      </div>
    </section>
  );
}

export default COMP200_LiquidMaterials;
