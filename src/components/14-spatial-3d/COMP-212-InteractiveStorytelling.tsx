import { useRef, useEffect, useState, type RefObject } from 'react';
import * as THREE from 'three';
import { useInteractionMode, useScrollProgress } from '../../lib/interaction/modeContext';

export interface COMP212Props {
  className?: string;
  ariaLabel?: string;
}

interface StoryBeat {
  title: string;
  headline: string;
  excerpt: string;
  camPos: [number, number, number];
  lookAt: [number, number, number];
  glowHex: number;
  accent: string;
}

// <----INSERT YOUR TYPOGRAPHY / COPY----->
const STORY_BEATS: StoryBeat[] = [
  {
    title: 'The forest awakes',
    headline: 'THE CANOPY BREATHES',
    excerpt: 'Dawnmist stirs across the obsidian floor as dormant moss ignites with bioluminescent pulse.',
    camPos: [-6, 5.2, 20],
    lookAt: [-2, 1.8, 4],
    glowHex: 0x6ee7b7,
    accent: '#6ee7b7',
  },
  {
    title: 'Roots remember',
    headline: 'ANCIENT MYCELIUM',
    excerpt: 'Beneath floating basalt groves, luminous root arteries weave memory from stone to seed.',
    camPos: [-1.5, 4.0, 14.5],
    lookAt: [0, 1.5, 0],
    glowHex: 0x8fd694,
    accent: '#8fd694',
  },
  {
    title: 'Moonlight filters through',
    headline: 'SILVER SOLSTICE',
    excerpt: 'Silver rays slice the canopy fog, awakening suspended spore constellations in mid-air.',
    camPos: [3.2, 5.8, 9.5],
    lookAt: [0.5, 2.2, -5],
    glowHex: 0xa7f3d0,
    accent: '#a7f3d0',
  },
  {
    title: 'A path appears',
    headline: 'THE EMERALD THREAD',
    excerpt: 'Step onto the suspended spine of light winding deeper toward the sanctuary clearing.',
    camPos: [1.0, 3.6, 3.5],
    lookAt: [0, 2.3, -12],
    glowHex: 0x34d399,
    accent: '#34d399',
  },
  {
    title: 'The ancient gate opens',
    headline: 'THRESHOLD OF LIGHT',
    excerpt: 'Monolithic woodland arches part to reveal the living heart of the botanical abyss.',
    camPos: [0, 3.0, -4.5],
    lookAt: [0, 2.8, -16],
    glowHex: 0xd9ff3f,
    accent: '#d9ff3f',
  },
];

/**
 * COMP-212 — Interactive Storytelling (Elevated Spatial Narrative)
 * Botanical Deep Green #0B1712 + #8FD694 / #D9FF3F
 * 5-chapter spatial woodland journey: GLSL displaced islands, luminous spline path,
 * volumetric moonlight shafts, monumental Ancient Gate threshold, firefly shaders,
 * dual Cursor parallax + native Scroll fly-through choreography.
 */
// <----INSERT YOUR CUSTOM CONTENT / INPUT----->
export function COMP_212_InteractiveStorytelling({
  className = '',
  ariaLabel = 'Interactive storytelling spatial experience',
}: COMP212Props): React.ReactElement {
  const sectionRef: RefObject<HTMLDivElement | null> = useRef<HTMLDivElement>(null);
  const canvasRef: RefObject<HTMLDivElement | null> = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number>(0);
  const mouseRef = useRef({ x: 0, y: 0 });
  const timeRef = useRef(0);
  const beatRef = useRef(0);
  const [activeBeat, setActiveBeat] = useState(0);

  const interactionMode = useInteractionMode();
  const isScrollMode = interactionMode === 'scroll';
  const scrollProgress = useScrollProgress(sectionRef, isScrollMode);
  const scrollRef = useRef(0);
  const isScrollRef = useRef(isScrollMode);
  scrollRef.current = scrollProgress;
  isScrollRef.current = isScrollMode;

  useEffect(() => {
    if (!isScrollMode) return;
    setActiveBeat(Math.min(STORY_BEATS.length - 1, Math.floor(scrollProgress * (STORY_BEATS.length - 0.001))));
  }, [isScrollMode, scrollProgress]);

  beatRef.current = activeBeat;

  useEffect(() => {
    const container = canvasRef.current;
    if (!container) return undefined;

    let disposed = false;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const width = container.clientWidth || 800;
    const height = container.clientHeight || 700;

    // <----3D-DESIGN OF YOUR CHOICE----->
    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x0b1712, 0.032);

    const camera = new THREE.PerspectiveCamera(48, width / Math.max(height, 1), 0.1, 200);
    camera.position.set(-6, 5.2, 20);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.domElement.style.position = 'absolute';
    renderer.domElement.style.inset = '0';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.zIndex = '0';
    renderer.domElement.style.pointerEvents = 'none';
    container.appendChild(renderer.domElement);

    // ---- GLSL island displacement material ----
    const islandVert = `
      varying vec3 vNormal;
      varying vec3 vPosition;
      varying float vHeight;
      uniform float uTime;
      uniform float uDisplace;
      uniform vec2 uMouse;
      void main() {
        vNormal = normalize(normalMatrix * normal);
        vPosition = position;
        float n = sin(position.x * 1.4 + uTime) * cos(position.z * 1.4 + uTime) * 0.5 + 0.5;
        n += sin(position.y * 2.1 - uTime * 0.5) * 0.35;
        float ptrPulse = 1.0 + 0.25 * (uMouse.x * sign(position.x) + uMouse.y * sign(position.y));
        vHeight = n;
        vec3 p = position + normal * n * uDisplace * clamp(ptrPulse, 0.7, 1.4);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
      }
    `;

    const islandFrag = `
      varying vec3 vNormal;
      varying vec3 vPosition;
      varying float vHeight;
      uniform vec3 uGlow;
      void main() {
        float fresnel = 1.0 - max(dot(normalize(vNormal), vec3(0.0, 0.9, 0.35)), 0.0);
        fresnel = pow(fresnel, 2.2);
        vec3 base = vec3(0.04, 0.09, 0.07);
        vec3 glow = mix(base, uGlow, vHeight * 0.45 + fresnel * 0.72);
        float grain = fract(sin(dot(vPosition.xz, vec2(12.9898, 78.233))) * 43758.5453);
        glow += grain * 0.03;
        gl_FragColor = vec4(glow, 0.95);
      }
    `;

    // <----3D-DESIGN OF YOUR CHOICE----->
    const islandMat = new THREE.ShaderMaterial({
      vertexShader: islandVert,
      fragmentShader: islandFrag,
      uniforms: {
        uTime: { value: 0 },
        uDisplace: { value: 0.58 },
        uGlow: { value: new THREE.Color(0x8fd694) },
        uMouse: { value: new THREE.Vector2(0, 0) },
      },
      side: THREE.DoubleSide,
      transparent: true,
      depthWrite: true,
    });

    // ---- Floating islands & chapter sanctuary landmarks ----
    const islands: THREE.Mesh[] = [];
    // <----3D-DESIGN OF YOUR CHOICE----->
    const islandGeo = new THREE.IcosahedronGeometry(1.75, 2);
    const fixedCoords: [number, number, number, number][] = [
      [-6.5, 2.2, 11, 1.05], [-3.8, 1.1, 6, 0.85], [4.5, 2.6, 9, 1.1],
      [-5.5, 3.0, 1, 1.2], [5.2, 1.6, 2, 0.95], [-4.2, 2.4, -5, 1.0],
      [4.8, 3.2, -6, 1.25], [-6.8, 1.9, -11, 1.15], [6.2, 2.5, -12, 1.1],
      [0.2, 5.2, -2, 0.8], [-2.2, 0.8, 14, 0.75], [3.0, 0.9, 15, 0.8],
      [-8.5, 4.1, -3, 1.3], [8.5, 3.8, -8, 1.2],
    ];
    for (let i = 0; i < fixedCoords.length; i++) {
      const [ix, iy, iz, sc] = fixedCoords[i];
      // <----3D-DESIGN OF YOUR CHOICE----->
      const mesh = new THREE.Mesh(islandGeo, islandMat);
      mesh.position.set(ix, iy, iz);
      mesh.scale.setScalar(sc);
      scene.add(mesh);
      islands.push(mesh);
    }

    // ---- Luminous woodland path spline ----
    const pathCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-4.5, -0.4, 15),
      new THREE.Vector3(-1.2, 0.1, 8),
      new THREE.Vector3(1.6, 0.6, 1),
      new THREE.Vector3(0.4, 1.0, -7),
      new THREE.Vector3(0, 1.4, -15),
    ]);
    // <----3D-DESIGN OF YOUR CHOICE----->
    const pathGeo = new THREE.TubeGeometry(pathCurve, 48, 0.08, 8, false);
    const pathMat = new THREE.MeshBasicMaterial({ color: 0x8fd694, transparent: true, opacity: 0.72 });
    const pathMesh = new THREE.Mesh(pathGeo, pathMat);
    scene.add(pathMesh);

    // <----3D-DESIGN OF YOUR CHOICE----->
    const stoneGeo = new THREE.CylinderGeometry(0.65, 0.8, 0.16, 6);
    // <----INSERT YOUR CARD DESIGN----->
    const stoneMat = new THREE.MeshBasicMaterial({ color: 0x34d399, wireframe: true, transparent: true, opacity: 0.55 });
    const waypoints: THREE.Mesh[] = [];
    for (let i = 0; i < STORY_BEATS.length; i++) {
      const pt = pathCurve.getPointAt(i / (STORY_BEATS.length - 1));
      const marker = new THREE.Mesh(stoneGeo, stoneMat);
      marker.position.copy(pt);
      marker.position.y += 0.12;
      scene.add(marker);
      waypoints.push(marker);
    }

    // ---- Ancient Woodland Gate arch (Beat 05 destination) ----
    // <----3D-DESIGN OF YOUR CHOICE----->
    const gateGroup = new THREE.Group();
    gateGroup.position.set(0, 2.7, -15.5);
    const gateOuterGeo = new THREE.TorusGeometry(3.4, 0.11, 12, 48);
    const gateOuterMat = new THREE.MeshBasicMaterial({ color: 0xd9ff3f, transparent: true, opacity: 0.82 });
    const gateOuter = new THREE.Mesh(gateOuterGeo, gateOuterMat);
    const gateInnerGeo = new THREE.TorusGeometry(2.55, 0.06, 10, 48);
    const gateInnerMat = new THREE.MeshBasicMaterial({ color: 0x8fd694, transparent: true, opacity: 0.65 });
    const gateInner = new THREE.Mesh(gateInnerGeo, gateInnerMat);
    gateGroup.add(gateOuter, gateInner);
    scene.add(gateGroup);

    // ---- Volumetric moonlight shafts ----
    // <----3D-DESIGN OF YOUR CHOICE----->
    const beamGeo = new THREE.ConeGeometry(2.6, 16, 20, 1, true);
    const beamMat = new THREE.MeshBasicMaterial({
      color: 0xa7f3d0,
      transparent: true,
      opacity: 0.055,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const beams: THREE.Mesh[] = [];
    const beamCoords: [number, number, number][] = [[-2.5, 6.5, 4], [1.5, 7.0, -4], [0, 7.2, -13]];
    for (const [bx, by, bz] of beamCoords) {
      // <----3D-DESIGN OF YOUR CHOICE----->
      const beam = new THREE.Mesh(beamGeo, beamMat);
      beam.position.set(bx, by, bz);
      beam.rotation.z = 0.14;
      scene.add(beam);
      beams.push(beam);
    }

    // ---- Emissive firefly spore particles ----
    const particleCount = 520;
    // <----3D-DESIGN OF YOUR CHOICE----->
    const particleGeo = new THREE.BufferGeometry();
    const positions = new Float32Array(particleCount * 3);
    const colors = new Float32Array(particleCount * 3);
    const sizes = new Float32Array(particleCount);
    const offsets = new Float32Array(particleCount);

    for (let i = 0; i < particleCount; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 32;
      positions[i * 3 + 1] = Math.random() * 11;
      positions[i * 3 + 2] = -20 + Math.random() * 40;
      const lime = i % 5 === 0;
      colors[i * 3] = lime ? 0.85 : 0.45 + Math.random() * 0.45;
      colors[i * 3 + 1] = 0.92;
      colors[i * 3 + 2] = lime ? 0.25 : 0.5 + Math.random() * 0.35;
      sizes[i] = Math.random() * 0.18 + 0.07;
      offsets[i] = Math.random() * Math.PI * 2;
    }
    particleGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    particleGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    particleGeo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    particleGeo.setAttribute('aOffset', new THREE.BufferAttribute(offsets, 1));

    // <----3D-DESIGN OF YOUR CHOICE----->
    const particleMat = new THREE.ShaderMaterial({
      vertexShader: `
        attribute float aSize;
        attribute float aOffset;
        varying vec3 vColor;
        uniform float uTime;
        void main() {
          vColor = color;
          vec3 p = position;
          p.y += sin(uTime * 1.4 + aOffset) * 0.45;
          p.x += cos(uTime * 0.9 + aOffset) * 0.22;
          gl_PointSize = aSize * 52.0 * (1.0 + 0.45 * sin(uTime * 2.2 + aOffset));
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }
      `,
      fragmentShader: `
        varying vec3 vColor;
        void main() {
          float d = length(gl_PointCoord - vec2(0.5));
          if (d > 0.5) discard;
          float alpha = pow(1.0 - d * 2.0, 1.4);
          gl_FragColor = vec4(vColor, alpha * 0.92);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      vertexColors: true,
      uniforms: { uTime: { value: 0 } },
    });

    // <----3D-DESIGN OF YOUR CHOICE----->
    const particles = new THREE.Points(particleGeo, particleMat);
    scene.add(particles);

    // ---- Wireframe ground terrain contour ----
    // <----3D-DESIGN OF YOUR CHOICE----->
    const groundGeo = new THREE.PlaneGeometry(80, 80, 28, 28);
    const groundMat = new THREE.MeshStandardMaterial({
      color: 0x0b1712,
      emissive: 0x062116,
      wireframe: true,
      transparent: true,
      opacity: 0.42,
      roughness: 1,
      metalness: 0,
    });
    // <----3D-DESIGN OF YOUR CHOICE----->
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -1.1;
    scene.add(ground);

    const ambient = new THREE.AmbientLight(0xffffff, 0.3);
    scene.add(ambient);
    const moon = new THREE.DirectionalLight(0x8fd694, 0.95);
    moon.position.set(12, 24, -8);
    scene.add(moon);

    const onPointerMove = (event: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      mouseRef.current.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      mouseRef.current.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    };
    container.addEventListener('pointermove', onPointerMove);

    const onResize = () => {
      if (disposed || !container) return;
      const w = container.clientWidth || 800;
      const h = container.clientHeight || 700;
      camera.aspect = w / Math.max(h, 1);
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(onResize) : null;
    ro?.observe(container);

    const lookVec = new THREE.Vector3(-2, 1.8, 4);
    const targetPos = new THREE.Vector3();
    const targetLook = new THREE.Vector3();
    const glowTargetColor = new THREE.Color();

    const animate = () => {
      if (disposed || renderer.getContext().isContextLost()) return;
      if (!reducedMotion) {
        rafRef.current = requestAnimationFrame(animate);
        timeRef.current += 0.016;

        const isScroll = isScrollRef.current;
        const sp = scrollRef.current;

        // Interpolate along chapters smoothly in Scroll mode, or snap to activeBeat in Cursor mode
        if (isScroll) {
          const exact = sp * (STORY_BEATS.length - 1);
          const idxA = Math.min(STORY_BEATS.length - 2, Math.floor(exact));
          const frac = exact - idxA;
          const a = STORY_BEATS[idxA];
          const b = STORY_BEATS[idxA + 1];
          targetPos.set(
            a.camPos[0] + (b.camPos[0] - a.camPos[0]) * frac,
            a.camPos[1] + (b.camPos[1] - a.camPos[1]) * frac,
            a.camPos[2] + (b.camPos[2] - a.camPos[2]) * frac
          );
          targetLook.set(
            a.lookAt[0] + (b.lookAt[0] - a.lookAt[0]) * frac,
            a.lookAt[1] + (b.lookAt[1] - a.lookAt[1]) * frac,
            a.lookAt[2] + (b.lookAt[2] - a.lookAt[2]) * frac
          );
        } else {
          const b = STORY_BEATS[beatRef.current] ?? STORY_BEATS[0];
          targetPos.set(
            b.camPos[0] + mouseRef.current.x * 3.4,
            b.camPos[1] + mouseRef.current.y * 1.6,
            b.camPos[2] - mouseRef.current.y * 1.4
          );
          targetLook.set(
            b.lookAt[0] + mouseRef.current.x * 1.5,
            b.lookAt[1] + mouseRef.current.y * 0.8,
            b.lookAt[2]
          );
        }

        const lerpRate = isScroll ? 0.14 : 0.055;
        camera.position.lerp(targetPos, lerpRate);
        lookVec.lerp(targetLook, lerpRate);
        camera.lookAt(lookVec);

        const activeData = STORY_BEATS[beatRef.current] ?? STORY_BEATS[0];
        glowTargetColor.setHex(activeData.glowHex);
        (islandMat.uniforms.uGlow.value as THREE.Color).lerp(glowTargetColor, 0.06);
        islandMat.uniforms.uTime.value = timeRef.current;
        (islandMat.uniforms.uMouse.value as THREE.Vector2).set(mouseRef.current.x, mouseRef.current.y);
        particleMat.uniforms.uTime.value = timeRef.current;

        islands.forEach((island, i) => {
          island.rotation.y += 0.004 + i * 0.0005;
          island.position.y += Math.sin(timeRef.current + i) * 0.004;
        });

        waypoints.forEach((wp, wi) => {
          wp.rotation.y = timeRef.current * (wi === beatRef.current ? 1.4 : 0.4);
          const ws = wi === beatRef.current ? 1.32 : 0.9;
          wp.scale.setScalar(wp.scale.x + (ws - wp.scale.x) * 0.1);
        });

        gateGroup.rotation.z = timeRef.current * 0.16;
        gateInner.rotation.z = -timeRef.current * 0.3;
        gateOuterMat.opacity = beatRef.current >= 3 || (isScroll && sp > 0.65) ? 0.95 : 0.55;
        beamMat.opacity = beatRef.current >= 2 || (isScroll && sp > 0.35) ? 0.085 : 0.03;

        particles.rotation.y = timeRef.current * 0.04;
      }

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafRef.current);
      container.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('resize', onResize);
      ro?.disconnect();
      islandGeo.dispose();
      islandMat.dispose();
      pathGeo.dispose();
      pathMat.dispose();
      stoneGeo.dispose();
      stoneMat.dispose();
      gateOuterGeo.dispose();
      gateOuterMat.dispose();
      gateInnerGeo.dispose();
      gateInnerMat.dispose();
      beamGeo.dispose();
      beamMat.dispose();
      particleGeo.dispose();
      particleMat.dispose();
      groundGeo.dispose();
      groundMat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveBeat((b) => (b + 1) % STORY_BEATS.length);
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveBeat((b) => (b - 1 + STORY_BEATS.length) % STORY_BEATS.length);
    }
  };

  const current = STORY_BEATS[activeBeat] ?? STORY_BEATS[0];

  return (
    <div
      ref={sectionRef}
      className={[
        'relative w-full bg-[#0b1712] rounded-2xl border border-green-900/30 shadow-2xl',
        isScrollMode ? 'min-h-[260vh]' : 'min-h-[700px] overflow-hidden',
        className,
      ].filter(Boolean).join(' ')}
      aria-label={ariaLabel}
      role="region"
      tabIndex={0}
      onKeyDown={handleKeyDown}
    >
      <div
        ref={canvasRef}
        className={`relative w-full ${isScrollMode ? 'sticky top-0 h-screen overflow-hidden' : 'min-h-[700px] overflow-hidden'}`}
      >
        <div className="relative z-10 h-full min-h-[700px] pointer-events-none flex flex-col justify-between p-6 md:p-10">
          {/* Top header + interactive chapter dots / Scroll HUD */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <span className="h-2 w-2 rounded-full animate-pulse" style={{ backgroundColor: current.accent }} />
              <span className="text-[#e8efea]/90 font-mono text-xs md:text-sm tracking-[0.22em] uppercase">
                COMP-212 · FOREST SANCTUARY
              </span>
            </div>

            <div className="pointer-events-auto flex items-center gap-3 rounded-full bg-[#0b1712]/80 border border-[#8fd694]/30 px-4 py-1.5 backdrop-blur-md">
              <span className="text-[11px] font-mono tracking-wider uppercase" style={{ color: current.accent }}>
                {isScrollMode ? `SCROLL ${String(Math.round(scrollProgress * 100)).padStart(2, '0')}% · ` : ''}
                0{activeBeat + 1} · {current.title}
              </span>
              <div className="flex items-center gap-1.5" role="tablist" aria-label="Story chapters">
                {STORY_BEATS.map((beat, i) => (
                  <button
                    key={beat.title}
                    type="button"
                    role="tab"
                    aria-selected={i === activeBeat}
                    aria-label={beat.title}
                    onClick={() => setActiveBeat(i)}
                    className={`h-2 rounded-full transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-[#8fd694] ${
                      i === activeBeat
                        ? 'w-6 bg-[#d9ff3f] shadow-[0_0_10px_#d9ff3f]'
                        : 'w-2 bg-[#8fd694]/35 hover:bg-[#8fd694]/70'
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Middle narrative card + interactive chapter rail */}
          <div className="my-auto flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="max-w-xl rounded-2xl border border-[#8fd694]/25 bg-[#0b1712]/65 p-6 backdrop-blur-md">
              <p className="font-mono text-[10px] tracking-[0.28em] uppercase mb-2" style={{ color: current.accent }}>
                CHAPTER 0{activeBeat + 1} / 0{STORY_BEATS.length}
              </p>
              <h1 className="text-[#e8efea] font-serif text-3xl sm:text-5xl font-bold tracking-tight leading-[1.02]">
                {current.headline}
              </h1>
              <p className="mt-3 text-sm sm:text-base text-[#cbe6d2]/85 leading-relaxed">
                {current.excerpt}
              </p>
            </div>

            <div className="pointer-events-auto flex flex-wrap lg:flex-col gap-2">
              {STORY_BEATS.map((b, i) => {
                const active = i === activeBeat;
                return (
                  <button
                    key={b.title}
                    type="button"
                    onClick={() => setActiveBeat(i)}
                    className={`text-left px-3.5 py-2 rounded-xl border font-mono text-[11px] tracking-wider transition-all ${
                      active
                        ? 'border-[#d9ff3f]/70 bg-[#d9ff3f]/15 text-[#d9ff3f] translate-x-[-4px]'
                        : 'border-[#8fd694]/20 bg-[#0b1712]/60 text-[#b8dcc0]/70 hover:border-[#8fd694]/50 hover:text-white'
                    }`}
                  >
                    0{i + 1} · {b.title}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Bottom bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#8fd694]/15 pt-4 text-[11px] font-mono tracking-widest uppercase text-[#b8dcc0]/75">
            <span>{isScrollMode ? 'Scroll down to enter the Ancient Gate' : 'Move cursor to orbit · Click chapters or press ← →'}</span>
            <span>Botanical Deep Green · 3D Spline Journey</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default COMP_212_InteractiveStorytelling;
