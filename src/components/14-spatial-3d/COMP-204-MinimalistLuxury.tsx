import * as React from 'react';
import * as THREE from 'three';
import { useInteractionMode, useScrollProgress } from '../../lib/interaction/modeContext';

/* ============================================================================
   COMP-204 MinimalistLuxury — Bauhaus Cream / Cobalt (#FFFDF7 / #2563EB)
   Museum-grade minimalist luxury: refined kinetic 3D cards floating above a
   soft gradient void, precise cobalt typography, generous negative space with
   atmospheric depth, spring-driven card hover lift and rotation, and a subtle
   particle constellation. Full-viewport WebGL, instant mount at frame 0, zero
   dead space — luxury through restraint and craft.
   ============================================================================ */

interface COMP204Props {
  className?: string;
  reducedMotion?: boolean;
}

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const DEPTH_VS = `
  varying highp vec2 vUv;
  varying highp vec3 vPosition;
  varying highp vec3 vNormal;
  uniform float uTime;
  uniform float uDepth;
  void main() {
    vUv = uv;
    vPosition = position;
    vNormal = normal;
    vec3 p = position;
    float d = sin(position.x * 1.4 + uTime * 0.6) * 0.06;
    d += cos(position.z * 1.6 + uTime * 0.45) * 0.04;
    p += normal * d * uDepth;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;

// <----INSERT YOUR SHADER / VISUAL EFFECT----->
const DEPTH_FS = `
  varying highp vec2 vUv;
  varying highp vec3 vPosition;
  varying highp vec3 vNormal;
  uniform float uTime;
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform float uGrain;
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
  void main() {
    vec2 uv = vUv;
    float n = noise(uv * 3.0 + uTime * 0.15);
    n += noise(uv * 6.0 + uTime * 0.3) * 0.5;
    n += noise(uv * 12.0 + uTime * 0.6) * 0.25;
    n /= 1.75;

    float base = sin(vPosition.y * 2.0 + uTime * 0.4) * 0.5 + 0.5;
    base += n * 0.35;
    base = clamp(base, 0.0, 1.0);

    vec3 color = mix(uColorA, uColorB, base);

    float grain = (hash(uv * 150.0 + uTime * 4.0) - 0.5) * uGrain * 0.06;
    color += grain;

    float fresnel = pow(1.0 - dot(normalize(vNormal), vec3(0.0, 0.0, 1.0)), 4.0);
    color += vec3(0.3, 0.45, 0.95) * fresnel * 0.12;

    gl_FragColor = vec4(color, 1.0);
  }
`;

// <----INSERT YOUR CUSTOM CONTENT / INPUT----->
export function COMP204_MinimalistLuxury({
  className = '',
  reducedMotion = false,
}: COMP204Props) {
  const sectionRef = React.useRef<HTMLElement>(null);
  const containerRef = React.useRef<HTMLDivElement>(null);
  const rafRef = React.useRef<number>(0);
  const interactionMode = useInteractionMode();
  const isScrollMode = interactionMode === 'scroll';
  const scrollProgress = useScrollProgress(sectionRef, isScrollMode);
  const scrollRef = React.useRef(0);
  const isScrollRef = React.useRef(isScrollMode);
  scrollRef.current = scrollProgress;
  isScrollRef.current = isScrollMode;

  React.useEffect(() => {
    const el = containerRef.current;
    if (!el) return undefined;

    let disposed = false;
    const isReduced =
      reducedMotion ||
      (typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches);

    const w0 = el.clientWidth || 800;
    const h0 = el.clientHeight || 620;

    /* ---------- Scene ---------- */
    // <----3D-DESIGN OF YOUR CHOICE----->
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xfffdf7);
    scene.fog = new THREE.FogExp2(0xfffdf7, 0.065);

    const camera = new THREE.PerspectiveCamera(45, w0 / h0, 0.1, 120);
    camera.position.set(0, 0.2, 13.5);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      preserveDrawingBuffer: true,
      powerPreference: 'high-performance',
    });
    renderer.setSize(w0, h0);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0xfffdf7, 1);
    renderer.domElement.style.position = 'absolute';
    renderer.domElement.style.inset = '0';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.zIndex = '0';
    renderer.domElement.style.pointerEvents = 'none';
    el.appendChild(renderer.domElement);

    /* ---------- Lights ---------- */
    const ambient = new THREE.AmbientLight(0xffffff, 0.72);
    scene.add(ambient);
    const key = new THREE.DirectionalLight(0xffffff, 1.05);
    key.position.set(5, 10, 7);
    scene.add(key);
    const cobalt = new THREE.DirectionalLight(0x2563eb, 0.75);
    cobalt.position.set(-5, -4, 5);
    scene.add(cobalt);
    const fill = new THREE.DirectionalLight(0xffffff, 0.35);
    fill.position.set(0, -7, 4);
    scene.add(fill);

    /* ---------- Atmospheric depth plane (GLSL) ---------- */
    // <----3D-DESIGN OF YOUR CHOICE----->
    const depthGeo = new THREE.PlaneGeometry(15, 15, 120, 120);
    depthGeo.rotateX(-Math.PI / 2);
    const depthMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uColorA: { value: new THREE.Color(0xf7f3ea) },
        uColorB: { value: new THREE.Color(0xdbeafe) },
        uGrain: { value: 0.9 },
        uDepth: { value: 1.0 },
      },
      vertexShader: DEPTH_VS,
      fragmentShader: DEPTH_FS,
      transparent: true,
      side: THREE.DoubleSide,
    });
    // <----3D-DESIGN OF YOUR CHOICE----->
    const depth = new THREE.Mesh(depthGeo, depthMat);
    depth.position.y = -1.8;
    scene.add(depth);

    /* ---------- Kinetic 3D cards with crisp architectural outlines ---------- */
    const cardCount = 5;
    // <----INSERT YOUR CARD DESIGN----->
    const cards: THREE.Mesh[] = [];
    const cardBases: THREE.Vector3[] = [];
    const hoverEmissive = new THREE.Color(0x2563eb);
    const baseEmissive = new THREE.Color(0x000000);

    // <----INSERT YOUR CARD DESIGN----->
    const cardGeo = new THREE.BoxGeometry(2.5, 3.5, 0.12);
    // <----3D-DESIGN OF YOUR CHOICE----->
    const cardEdgesGeo = new THREE.EdgesGeometry(cardGeo);

    for (let i = 0; i < cardCount; i++) {
      // <----INSERT YOUR CARD DESIGN----->
      const mat = new THREE.MeshStandardMaterial({
        color: i === 0 ? 0x2563eb : 0xede9e0,
        roughness: 0.48,
        metalness: 0.08,
        transparent: true,
        opacity: i === 0 ? 0.96 : 0.9,
      });
      // <----INSERT YOUR CARD DESIGN----->
      const card = new THREE.Mesh(cardGeo, mat);
      // <----3D-DESIGN OF YOUR CHOICE----->
      const edgeMat = new THREE.LineBasicMaterial({
        color: i === 0 ? 0xffffff : 0x2563eb,
        transparent: true,
        opacity: i === 0 ? 0.45 : 0.32,
      });
      card.add(new THREE.LineSegments(cardEdgesGeo, edgeMat));

      const angle = (i / cardCount) * Math.PI * 2;
      const radius = 2.9 + (i % 2) * 0.45;
      const base = new THREE.Vector3(
        Math.cos(angle) * radius,
        0.15,
        Math.sin(angle) * radius * 0.75,
      );
      card.position.copy(base);
      card.lookAt(0, 0, 0);
      card.userData = {
        base: base.clone(),
        angle,
        i,
        lift: 0,
      };
      scene.add(card);
      cards.push(card);
      cardBases.push(base);
    }

    /* ---------- Particle constellation ---------- */
    const particleCount = 72;
    // <----3D-DESIGN OF YOUR CHOICE----->
    const particleGeo = new THREE.BufferGeometry();
    const particlePos = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      particlePos[i * 3] = (Math.random() - 0.5) * 15;
      particlePos[i * 3 + 1] = (Math.random() - 0.5) * 7 - 0.5;
      particlePos[i * 3 + 2] = (Math.random() - 0.5) * 14;
    }
    particleGeo.setAttribute('position', new THREE.Float32BufferAttribute(particlePos, 3));
    // <----3D-DESIGN OF YOUR CHOICE----->
    const particleMat = new THREE.PointsMaterial({
      color: 0x2563eb,
      size: 0.075,
      transparent: true,
      opacity: 0.65,
      sizeAttenuation: true,
    });
    // <----3D-DESIGN OF YOUR CHOICE----->
    const particles = new THREE.Points(particleGeo, particleMat);
    scene.add(particles);

    /* ---------- Interaction ---------- */
    const mouse = new THREE.Vector2();
    const raycaster = new THREE.Raycaster();
    let hoveredIdx = -1;
    const onPointerMove = (e: PointerEvent) => {
      const rect = el.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(mouse, camera);
      const hits = raycaster.intersectObjects(cards, false);
      hoveredIdx = hits.length > 0 ? cards.indexOf(hits[0].object as THREE.Mesh) : -1;
    };
    const onCardLeave = () => {
      hoveredIdx = -1;
    };
    el.addEventListener('pointermove', onPointerMove, { passive: true });
    el.addEventListener('pointerleave', onCardLeave);

    const onResize = () => {
      const w = el.clientWidth || 800;
      const h = el.clientHeight || 620;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    const clock = new THREE.Clock();

    const stepFrame = () => {
      const t = clock.getElapsedTime();
      const isScroll = isScrollRef.current;
      const sp = scrollRef.current;

      depthMat.uniforms.uTime.value = isReduced ? 0 : t + (isScroll ? sp * 3.0 : 0);
      depthMat.uniforms.uDepth.value = isReduced ? 0.3 : isScroll ? 0.8 + Math.sin(sp * Math.PI) * 0.65 : 1.0;

      const cardCount = cards.length;
      const scrollSpin = isScroll ? sp * Math.PI * 2 * ((cardCount - 1) / Math.max(1, cardCount)) : 0;
      const focusIdx = isScroll ? Math.min(cardCount - 1, Math.floor(sp * (cardCount - 0.001))) : -1;

      /* kinetic cards: slow orbital drift + hover lift + Scroll carousel rotation */
      cards.forEach((card, i) => {
        const base = cardBases[i];
        const a = card.userData.angle + (isScroll ? -scrollSpin : isReduced ? 0 : t * 0.08 * (i % 2 === 0 ? 1 : -1));
        const isFocus = isScroll ? focusIdx === i : hoveredIdx === i;
        const targetLift = isFocus ? 1.35 : 0;
        card.userData.lift += (targetLift - card.userData.lift) * 0.14;

        if (isScroll) {
          const r = (2.9 + (i % 2) * 0.45) + (isFocus ? 1.1 : 0);
          const orbitAng = a + Math.PI * 0.5;
          card.position.x = Math.cos(orbitAng) * r;
          card.position.z = Math.sin(orbitAng) * r * 0.82;
          card.position.y = (isFocus ? 0.35 : -0.1) + card.userData.lift * 0.55;
          card.lookAt(camera.position.x, card.position.y, camera.position.z);
        } else {
          card.position.x = base.x + Math.cos(a) * 0.14;
          card.position.z = base.z + Math.sin(a) * 0.14;
          card.position.y = base.y + card.userData.lift;
          card.rotation.y = a + mouse.x * 0.18;
          card.rotation.x = mouse.y * 0.16;
          card.rotation.z = isReduced ? 0 : Math.sin(t * 0.7 + i) * 0.04;
        }

        const cardMat = card.material as THREE.MeshStandardMaterial;
        if (isFocus) {
          cardMat.emissive.copy(hoverEmissive);
          cardMat.emissiveIntensity = 0.36;
          card.scale.setScalar(isScroll ? 1.24 : 1.07);
        } else {
          cardMat.emissive.copy(baseEmissive);
          cardMat.emissiveIntensity = 0;
          card.scale.setScalar(isScroll ? 0.9 : 1);
        }
      });

      particles.rotation.y = isReduced ? 0 : isScroll ? sp * Math.PI * 1.4 : t * 0.03;

      camera.position.y = isScroll ? 0.65 - sp * 0.45 : 0;
      camera.lookAt(0, 0, 0);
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
      el.removeEventListener('pointerleave', onCardLeave);
      window.removeEventListener('resize', onResize);
      if (renderer.domElement.parentNode === el) {
        el.removeChild(renderer.domElement);
      }
      renderer.dispose();
      scene.traverse((o) => {
        if ((o as THREE.Mesh | THREE.Points | THREE.LineSegments).geometry) {
          (o as THREE.Mesh | THREE.Points | THREE.LineSegments).geometry.dispose();
        }
        const mat = (o as THREE.Mesh | THREE.Points | THREE.LineSegments).material;
        if (mat) (Array.isArray(mat) ? mat : [mat]).forEach((m) => m.dispose());
      });
    };
  }, [reducedMotion]);

  const scrollCardIdx = Math.min(5, Math.floor(scrollProgress * 5.999));
  const scrollPct = String(Math.round(scrollProgress * 100)).padStart(2, '0');

  return (
    <section
      ref={sectionRef}
      className={`relative w-full bg-[#fffdf7] text-[#1a1a1a] ${isScrollMode ? 'min-h-[250vh]' : 'min-h-[620px] overflow-hidden'} ${className}`}
      data-preview-ready="true"
      aria-label="Minimalist luxury kinetic 3D cards"
    >
      <div
        ref={containerRef}
        className={`relative w-full flex flex-col justify-between p-6 md:p-8 ${isScrollMode ? 'sticky top-0 h-screen overflow-hidden' : 'min-h-[620px]'}`}
      >
      <div className="relative z-20 flex justify-between items-start pointer-events-none">
        <span className="text-xs font-mono text-[#1a1a1a]/60 tracking-widest uppercase">
          COMP-204 &bull; Maison
        </span>
        <span className="text-xs font-mono text-[#2563eb] tracking-widest uppercase">
          {isScrollMode ? `SCROLL · ${scrollPct}% · SLAB 0${scrollCardIdx + 1}/06` : 'Minimalist luxury'}
        </span>
      </div>

      <div className="relative z-10 pointer-events-none flex flex-col items-center justify-center text-center my-auto py-8">
        <div className="bg-[#fffdf7]/82 backdrop-blur-[3px] px-7 py-6 rounded-2xl border border-[#1a1a1a]/10 shadow-sm">
          <div className="inline-block mb-3 px-4 py-1 rounded text-[clamp(0.7rem,1.4vw,0.85rem)] font-semibold text-[#2563eb] tracking-[0.38em] uppercase border border-[#2563eb]/35 bg-[#2563eb]/8">
            Maison
          </div>
          <h2
            className="font-light uppercase tracking-[0.14em] leading-none drop-shadow-[0_2px_0_rgba(37,99,235,0.18)] text-[#1a1a1a]"
            style={{
              fontSize: 'clamp(2.2rem, 7.5vw, 5rem)',
              lineHeight: 0.94,
              fontWeight: 300,
            }}
          >
            ESSENTIAL
          </h2>
          <p className="mt-4 text-[clamp(0.88rem,1.6vw,1.08rem)] text-[#1a1a1a]/80 leading-relaxed font-serif max-w-[44ch]">
            Minimalist luxury through restraint: kinetic 3D cards, refined
            typography, atmospheric depth.
          </p>
        </div>
      </div>

      <div className="relative z-20 flex justify-between items-end pointer-events-none text-[11px] font-mono uppercase tracking-widest text-[#1a1a1a]/50">
        <span>{isScrollMode ? 'Scroll to orbit 3D luxury slabs' : 'Orbital 3D Slabs'}</span>
        <span>Atmospheric GLSL Depth</span>
      </div>
      </div>

      <div className="sr-only" aria-live="polite" aria-atomic="true">
        Minimalist luxury: kinetic 3D cards, cobalt accents, atmospheric depth plane
      </div>
    </section>
  );
}

export default COMP204_MinimalistLuxury;
