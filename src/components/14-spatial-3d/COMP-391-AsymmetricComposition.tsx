import React, { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { useInteractionMode, useScrollProgress } from '../../lib/interaction/modeContext';

/**
 * Comp216AsymmetricComposition (COMP-391)
 *
 * Architectural Three.js asymmetric 3D composition featuring:
 *  • Single-init WebGL scene with 4 distinct sculptural polyhedral clusters
 *  • Ref-driven pointer magnetic parallax & spring-damped camera choreography
 *  • Asymmetric editorial magazine overlay with high-contrast WCAG AA typography
 *  • Live WebGL / SVG fallback handling & strict GPU resource disposal
 *  • Full prefers-reduced-motion support + interactive drift pause/reset
 *  • Keyboard navigation (arrows, j/k, 1-4 cluster select, p pause, Escape reset)
 *  • Zero-prop standalone mounting with optional initialCluster & className
 */

export interface AsymmetricCompositionProps {
  initialCluster?: number;
  className?: string;
}

interface ClusterConfig {
  readonly id: string;
  readonly indexLabel: string;
  readonly label: string;
  readonly colorHex: string;
  readonly threeColor: number;
  readonly edgeColor: number;
  readonly count: number;
  readonly materialSpec: string;
  readonly coordsLabel: string;
  readonly anchor: readonly [number, number, number];
  readonly cameraOffset: readonly [number, number, number];
  readonly description: string;
}

interface ClusterMeshRecord {
  mesh: THREE.Mesh;
  material: THREE.MeshStandardMaterial;
  wireMaterial: THREE.LineBasicMaterial;
  clusterIdx: number;
  basePos: THREE.Vector3;
  baseRot: THREE.Euler;
  baseScale: number;
  phase: number;
  rotSpeedX: number;
  rotSpeedY: number;
  floatAmp: number;
  baseWireOpacity: number;
}

// <----INSERT YOUR CHART DATA----->
const CLUSTERS: readonly ClusterConfig[] = [
  {
    id: 'monolith',
    indexLabel: '01',
    label: 'MONOLITH',
    colorHex: '#edeae2',
    threeColor: 0xe6e1d6,
    edgeColor: 0xe2be53,
    count: 8,
    materialSpec: 'BRUSHED ALABASTER',
    coordsLabel: '+1.45 · +0.20 · +0.30',
    anchor: [1.45, 0.2, 0.3],
    cameraOffset: [1.2, 0.55, 7.6],
    description:
      'Cantilevered architectural slabs anchored off-axis to counterbalance open typographic negative space.',
  },
  {
    id: 'shard',
    indexLabel: '02',
    label: 'SHARD',
    colorHex: '#e2be53',
    threeColor: 0xd4af37,
    edgeColor: 0xfff3c4,
    count: 12,
    materialSpec: 'BURNISHED BRASS',
    coordsLabel: '+1.05 · -0.15 · +0.55',
    anchor: [1.05, -0.15, 0.55],
    cameraOffset: [0.35, -0.35, 7.25],
    description:
      'Faceted crystalline octahedra and elongated tetrahedra suspended in golden-ratio orbital shear.',
  },
  {
    id: 'void',
    indexLabel: '03',
    label: 'VOID',
    colorHex: '#8d96aa',
    threeColor: 0x161923,
    edgeColor: 0xe2be53,
    count: 6,
    materialSpec: 'OBSIDIAN / WIREFRAME',
    coordsLabel: '+1.75 · +0.10 · -0.10',
    anchor: [1.75, 0.1, -0.1],
    cameraOffset: [2.1, -0.5, 7.7],
    description:
      'Dense basalt polyhedra etched with luminous brass contours that carve sculptural volume from shadow.',
  },
  {
    id: 'prism',
    indexLabel: '04',
    label: 'PRISM',
    colorHex: '#8ea8c8',
    threeColor: 0x8ea8c8,
    edgeColor: 0xe0ecff,
    count: 10,
    materialSpec: 'ANODIZED TITANIUM',
    coordsLabel: '+1.20 · +0.42 · +0.20',
    anchor: [1.2, 0.42, 0.2],
    cameraOffset: [0.9, 1.1, 7.45],
    description:
      'Triangular titanium prisms and machined torus arcs catching cool directional rim illumination.',
  },
] as const;

/** Deterministic PRNG so asymmetric placement stays curated across renders. */
function createSeededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function clampClusterIndex(index: number): number {
  if (!Number.isFinite(index)) return 0;
  return Math.max(0, Math.min(CLUSTERS.length - 1, Math.floor(index)));
}

// <----INSERT YOUR CUSTOM CONTENT / INPUT----->
export function Comp216AsymmetricComposition({
  initialCluster = 0,
  className = '',
}: AsymmetricCompositionProps = {}) {
  const interactionMode = useInteractionMode();
  const isScrollMode = interactionMode === 'scroll';
  const scrollWrapRef = useRef<HTMLDivElement | null>(null);
  const scrollProgress = useScrollProgress(scrollWrapRef, isScrollMode);

  const containerRef = useRef<HTMLElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [activeIdx, setActiveIdx] = useState(() => clampClusterIndex(initialCluster));
  const [isPaused, setIsPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [webglReady, setWebglReady] = useState(true);

  // Refs drive the WebGL render loop directly without recreating the renderer.
  const activeIdxRef = useRef(activeIdx);
  const isPausedRef = useRef(isPaused);
  const reducedMotionRef = useRef(reducedMotion);
  const isScrollRef = useRef(isScrollMode);
  const scrollProgressRef = useRef(0);
  const pointerRef = useRef({ x: 0.5, y: 0.5 });
  const targetPointerRef = useRef({ x: 0.5, y: 0.5 });

  isScrollRef.current = isScrollMode;
  scrollProgressRef.current = scrollProgress;

  useEffect(() => {
    if (!isScrollMode) return;
    const idx = Math.min(CLUSTERS.length - 1, Math.floor(scrollProgress * CLUSTERS.length));
    setActiveIdx((prev) => (prev === idx ? prev : idx));
  }, [isScrollMode, scrollProgress]);

  useEffect(() => {
    activeIdxRef.current = activeIdx;
    isPausedRef.current = isPaused;
    reducedMotionRef.current = reducedMotion;
  }, [activeIdx, isPaused, reducedMotion]);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => {
      setReducedMotion(media.matches);
      reducedMotionRef.current = media.matches;
    };
    sync();
    media.addEventListener('change', sync);
    return () => media.removeEventListener('change', sync);
  }, []);

  const handlePointerMove = useCallback((e: React.PointerEvent<HTMLElement>) => {
    const container = containerRef.current;
    if (!container) return;
    const rect = container.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    targetPointerRef.current.x = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    targetPointerRef.current.y = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
  }, []);

  const handlePointerLeave = useCallback(() => {
    targetPointerRef.current.x = 0.5;
    targetPointerRef.current.y = 0.5;
  }, []);

  const resetComposition = useCallback(() => {
    setActiveIdx(0);
    setIsPaused(false);
    targetPointerRef.current.x = 0.5;
    targetPointerRef.current.y = 0.5;
  }, []);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLElement>) => {
      const targetTag = (e.target as HTMLElement | null)?.tagName;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown' || e.key === 'j' || e.key === 'J') {
        e.preventDefault();
        setActiveIdx((i) => (i + 1) % CLUSTERS.length);
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp' || e.key === 'k' || e.key === 'K') {
        e.preventDefault();
        setActiveIdx((i) => (i + CLUSTERS.length - 1) % CLUSTERS.length);
      } else if (e.key >= '1' && e.key <= '4') {
        setActiveIdx(Number(e.key) - 1);
      } else if (e.key === 'p' || e.key === 'P') {
        setIsPaused((prev) => !prev);
      } else if (e.key === ' ' && targetTag !== 'BUTTON') {
        e.preventDefault();
        setIsPaused((prev) => !prev);
      } else if (e.key === 'Escape') {
        resetComposition();
      }
    },
    [resetComposition]
  );

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglReady(false);
      return;
    }

    let disposed = false;
    let rafId = 0;

    const geometriesToDispose: THREE.BufferGeometry[] = [];
    const materialsToDispose: THREE.Material[] = [];

    const initialW = Math.max(container.clientWidth, 1);
    const initialH = Math.max(container.clientHeight, 1);

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(initialW, initialH, false);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;

    // <----3D-DESIGN OF YOUR CHOICE----->
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x07080d);
    scene.fog = new THREE.FogExp2(0x07080d, 0.042);

    const camera = new THREE.PerspectiveCamera(44, initialW / initialH, 0.1, 100);
    camera.position.set(1.2, 0.55, 7.6);

    // Sculptural 3-point lighting + dynamic cluster accent light
    const ambientLight = new THREE.AmbientLight(0x283044, 0.75);
    const hemiLight = new THREE.HemisphereLight(0xdce6f7, 0x16120c, 0.65);
    const keyLight = new THREE.DirectionalLight(0xfff5e0, 2.2);
    keyLight.position.set(4.5, 6.0, 5.0);

    const rimLight = new THREE.DirectionalLight(0x7ca4d6, 1.45);
    rimLight.position.set(-5.5, 2.0, -4.0);

    const accentLight = new THREE.PointLight(0xe2be53, 16, 22, 1.5);
    accentLight.position.set(1.6, 0.8, 3.0);

    scene.add(ambientLight, hemiLight, keyLight, rimLight, accentLight);

    // Architectural datum rings for depth framing
    // <----3D-DESIGN OF YOUR CHOICE----->
    const primaryRingGeo = new THREE.TorusGeometry(3.45, 0.011, 8, 128);
    const secondaryRingGeo = new THREE.TorusGeometry(2.35, 0.008, 8, 96);
    const primaryRingMat = new THREE.MeshBasicMaterial({
      color: 0xe2be53,
      transparent: true,
      opacity: 0.2,
    });
    const secondaryRingMat = new THREE.MeshBasicMaterial({
      color: 0x8ea8c8,
      transparent: true,
      opacity: 0.16,
    });
    geometriesToDispose.push(primaryRingGeo, secondaryRingGeo);
    materialsToDispose.push(primaryRingMat, secondaryRingMat);

    // <----3D-DESIGN OF YOUR CHOICE----->
    const primaryRing = new THREE.Mesh(primaryRingGeo, primaryRingMat);
    primaryRing.position.set(1.3, 0.05, -0.8);
    primaryRing.rotation.set(1.18, 0.42, 0.15);

    // <----3D-DESIGN OF YOUR CHOICE----->
    const secondaryRing = new THREE.Mesh(secondaryRingGeo, secondaryRingMat);
    secondaryRing.position.set(1.0, -0.25, 0.6);
    secondaryRing.rotation.set(0.75, -0.58, 0.4);

    scene.add(primaryRing, secondaryRing);

    // Subtle spatial dust field
    const rand = createSeededRandom(3912026);
    const particleCount = 170;
    const particlePositions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      particlePositions[i * 3] = (rand() - 0.35) * 14;
      particlePositions[i * 3 + 1] = (rand() - 0.5) * 9;
      particlePositions[i * 3 + 2] = (rand() - 0.5) * 10 - 1.5;
    }
    // <----3D-DESIGN OF YOUR CHOICE----->
    const particleGeo = new THREE.BufferGeometry();
    particleGeo.setAttribute('position', new THREE.BufferAttribute(particlePositions, 3));
    const particleMat = new THREE.PointsMaterial({
      color: 0xcbd4e6,
      size: 0.04,
      transparent: true,
      opacity: 0.5,
      sizeAttenuation: true,
    });
    geometriesToDispose.push(particleGeo);
    materialsToDispose.push(particleMat);
    // <----3D-DESIGN OF YOUR CHOICE----->
    const starField = new THREE.Points(particleGeo, particleMat);
    scene.add(starField);

    // Distinct polyhedral geometries per sculptural family
    const monolithGeos = [
      // <----3D-DESIGN OF YOUR CHOICE----->
      new THREE.BoxGeometry(0.42, 1.45, 0.34),
      new THREE.BoxGeometry(0.82, 0.38, 0.48),
      new THREE.BoxGeometry(0.55, 0.95, 0.55),
    ];
    const shardGeos = [
      new THREE.OctahedronGeometry(0.48, 0),
      new THREE.TetrahedronGeometry(0.56, 0),
    ];
    const voidGeos = [
      new THREE.IcosahedronGeometry(0.62, 0),
      new THREE.DodecahedronGeometry(0.56, 0),
    ];
    const prismGeos = [
      new THREE.CylinderGeometry(0.42, 0.42, 1.12, 3),
      new THREE.TorusGeometry(0.48, 0.095, 10, 36),
    ];

    const familyGeos = [monolithGeos, shardGeos, voidGeos, prismGeos];
    familyGeos.flat().forEach((g) => {
      geometriesToDispose.push(g);
    });

    const wireGeoCache = new Map<THREE.BufferGeometry, THREE.EdgesGeometry>();
    const getEdgesGeo = (geo: THREE.BufferGeometry): THREE.EdgesGeometry => {
      const existing = wireGeoCache.get(geo);
      if (existing) return existing;
      // <----3D-DESIGN OF YOUR CHOICE----->
      const created = new THREE.EdgesGeometry(geo, 18);
      wireGeoCache.set(geo, created);
      geometriesToDispose.push(created);
      return created;
    };

    const records: ClusterMeshRecord[] = [];

    CLUSTERS.forEach((cluster, ci) => {
      const geos = familyGeos[ci];
      const [ax, ay, az] = cluster.anchor;

      for (let i = 0; i < cluster.count; i++) {
        const geo = geos[i % geos.length];
        const isVoid = cluster.id === 'void';
        // <----3D-DESIGN OF YOUR CHOICE----->
        const mat = new THREE.MeshStandardMaterial({
          color: cluster.threeColor,
          metalness: isVoid ? 0.58 : ci === 1 ? 0.86 : 0.72,
          roughness: isVoid ? 0.3 : ci === 1 ? 0.18 : 0.24,
          emissive: isVoid ? 0x1e2336 : cluster.threeColor,
          emissiveIntensity: isVoid ? 0.15 : 0.05,
        });

        const baseWireOpacity = isVoid ? 0.55 : 0.22;
        // <----3D-DESIGN OF YOUR CHOICE----->
        const wireMat = new THREE.LineBasicMaterial({
          color: cluster.edgeColor,
          transparent: true,
          opacity: baseWireOpacity,
        });
        materialsToDispose.push(mat, wireMat);

        // <----3D-DESIGN OF YOUR CHOICE----->
        const mesh = new THREE.Mesh(geo, mat);
        const wire = new THREE.LineSegments(getEdgesGeo(geo), wireMat);
        mesh.add(wire);

        // Spiral-biased asymmetric distribution around each cluster anchor
        const angle = (i / cluster.count) * Math.PI * 2 + ci * 0.85;
        const radius = 0.75 + rand() * 1.95;
        const px = ax + Math.cos(angle) * radius * 1.15 + (rand() - 0.5) * 0.7;
        const py = ay + Math.sin(angle) * radius * 0.85 + (rand() - 0.5) * 0.8;
        const pz = az + (rand() - 0.5) * 2.8;

        const basePos = new THREE.Vector3(px, py, pz);
        const baseRot = new THREE.Euler(rand() * Math.PI, rand() * Math.PI, rand() * Math.PI * 0.5);
        const baseScale = 0.62 + rand() * 0.62;

        const isInitialActive = ci === activeIdxRef.current;
        const initialPullZ = isInitialActive ? 0.65 : -0.45;
        const initialScale = baseScale * (isInitialActive ? 1.22 : 0.8);

        mesh.position.set(basePos.x, basePos.y, basePos.z + initialPullZ);
        mesh.rotation.copy(baseRot);
        mesh.scale.setScalar(initialScale);
        if (isInitialActive) {
          mat.emissiveIntensity = isVoid ? 0.28 : 0.16;
          wireMat.opacity = Math.min(0.92, baseWireOpacity + 0.38);
        } else {
          mat.emissiveIntensity = 0.03;
          wireMat.opacity = baseWireOpacity * 0.5;
        }
        scene.add(mesh);

        records.push({
          mesh,
          material: mat,
          wireMaterial: wireMat,
          clusterIdx: ci,
          basePos,
          baseRot,
          baseScale,
          phase: rand() * Math.PI * 2,
          rotSpeedX: (0.14 + rand() * 0.25) * (i % 2 === 0 ? 1 : -1),
          rotSpeedY: (0.2 + rand() * 0.3) * (i % 3 === 0 ? -1 : 1),
          floatAmp: 0.09 + rand() * 0.12,
          baseWireOpacity,
        });
      }
    });

    const updateSize = () => {
      if (disposed) return;
      const w = Math.max(container.clientWidth, 1);
      const h = Math.max(container.clientHeight, 1);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(w, h, false);
    };

    const resizeObserver = new ResizeObserver(updateSize);
    resizeObserver.observe(container);
    window.addEventListener('resize', updateSize);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglReady(false);
    };
    const onContextRestored = () => {
      setWebglReady(true);
    };
    canvas.addEventListener('webglcontextlost', onContextLost);
    canvas.addEventListener('webglcontextrestored', onContextRestored);

    const initialClusterConfig = CLUSTERS[activeIdxRef.current];
    const cameraTargetPos = new THREE.Vector3(...initialClusterConfig.cameraOffset);
    camera.position.copy(cameraTargetPos);
    const lookAtCurrent = new THREE.Vector3(
      initialClusterConfig.anchor[0] - 1.65,
      initialClusterConfig.anchor[1],
      initialClusterConfig.anchor[2] * 0.35
    );
    camera.lookAt(lookAtCurrent);
    const lookAtGoal = lookAtCurrent.clone();
    const accentGoal = new THREE.Vector3(
      initialClusterConfig.anchor[0] + 0.4,
      initialClusterConfig.anchor[1] + 0.8,
      2.8
    );
    accentLight.position.copy(accentGoal);

    // Paint initial frame synchronously so mount screenshots capture complete scene immediately
    renderer.render(scene, camera);

    let lastTime = performance.now();
    let motionClock = 0;

    const animate = (now: number) => {
      if (disposed) return;
      const gl = renderer.getContext();
      if (!gl || gl.isContextLost()) return;

      const dt = Math.min((now - lastTime) * 0.001, 0.05);
      lastTime = now;

      const reduce = reducedMotionRef.current;
      const paused = isPausedRef.current;
      if (!reduce && !paused) {
        motionClock += dt;
      }

      const dampFast = 1 - Math.exp(-7 * dt);
      const dampMedium = 1 - Math.exp(-4.2 * dt);

      const ptr = pointerRef.current;
      const targetPtr = targetPointerRef.current;
      ptr.x += (targetPtr.x - ptr.x) * dampFast;
      ptr.y += (targetPtr.y - ptr.y) * dampFast;

      const sp = isScrollRef.current ? scrollProgressRef.current : 0;
      const active = CLUSTERS[activeIdxRef.current];
      const pxOffset = isScrollRef.current
        ? Math.sin(sp * Math.PI * 2) * 1.4
        : (ptr.x - 0.5) * (reduce ? 0.55 : 2.1);
      const pyOffset = isScrollRef.current
        ? (sp - 0.5) * 1.1
        : (ptr.y - 0.5) * (reduce ? -0.35 : -1.4);

      const orbitX = reduce ? 0 : Math.sin(motionClock * 0.38) * 0.55;
      const orbitY = reduce ? 0 : Math.cos(motionClock * 0.27) * 0.28;

      cameraTargetPos.set(
        active.cameraOffset[0] + pxOffset + orbitX,
        active.cameraOffset[1] + pyOffset + orbitY,
        active.cameraOffset[2] - sp * 1.15
      );
      camera.position.lerp(cameraTargetPos, dampMedium);

      // Keep look target subtly left-of-anchor so the 3D composition sits right-of-center
      lookAtGoal.set(
        active.anchor[0] - 1.65 + pxOffset * 0.15,
        active.anchor[1] + pyOffset * 0.15,
        active.anchor[2] * 0.35
      );
      lookAtCurrent.lerp(lookAtGoal, dampMedium);
      camera.lookAt(lookAtCurrent);

      accentGoal.set(active.anchor[0] + 0.4, active.anchor[1] + 0.8, 2.8);
      accentLight.position.lerp(accentGoal, dampMedium);

      // Gentle architectural ring drift
      primaryRing.rotation.z = 0.15 + motionClock * 0.08;
      secondaryRing.rotation.z = 0.4 - motionClock * 0.11;
      starField.rotation.y = motionClock * 0.025;

      // Update each sculptural element around its non-drifting basePos
      for (let i = 0; i < records.length; i++) {
        const rec = records[i];
        const isActive = rec.clusterIdx === activeIdxRef.current;

        const targetScale = rec.baseScale * (isActive ? 1.22 : 0.8);
        const nextScale = rec.mesh.scale.x + (targetScale - rec.mesh.scale.x) * dampFast;
        rec.mesh.scale.setScalar(nextScale);

        const floatY = reduce ? 0 : Math.sin(motionClock * 1.15 + rec.phase) * rec.floatAmp;
        const floatX = reduce ? 0 : Math.cos(motionClock * 0.75 + rec.phase) * (rec.floatAmp * 0.45);
        const attractX = isActive ? (ptr.x - 0.5) * 0.55 : (ptr.x - 0.5) * 0.14;
        const attractY = isActive ? (ptr.y - 0.5) * -0.45 : (ptr.y - 0.5) * -0.1;
        const focusPullZ = isActive ? 0.65 : -0.45;

        rec.mesh.position.x += (rec.basePos.x + floatX + attractX - rec.mesh.position.x) * dampMedium;
        rec.mesh.position.y += (rec.basePos.y + floatY + attractY - rec.mesh.position.y) * dampMedium;
        rec.mesh.position.z += (rec.basePos.z + focusPullZ - rec.mesh.position.z) * dampMedium;

        rec.mesh.rotation.x = rec.baseRot.x + motionClock * rec.rotSpeedX * (isActive ? 1.25 : 0.7);
        rec.mesh.rotation.y = rec.baseRot.y + motionClock * rec.rotSpeedY * (isActive ? 1.25 : 0.7);

        const targetEmissive = isActive ? (rec.clusterIdx === 2 ? 0.28 : 0.16) : 0.03;
        rec.material.emissiveIntensity += (targetEmissive - rec.material.emissiveIntensity) * dampFast;

        const targetWireOpacity = isActive ? Math.min(0.92, rec.baseWireOpacity + 0.38) : rec.baseWireOpacity * 0.5;
        rec.wireMaterial.opacity += (targetWireOpacity - rec.wireMaterial.opacity) * dampFast;
      }

      renderer.render(scene, camera);
      if (!disposed) {
        rafId = requestAnimationFrame(animate);
      }
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      window.removeEventListener('resize', updateSize);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      canvas.removeEventListener('webglcontextrestored', onContextRestored);

      geometriesToDispose.forEach((geo) => geo.dispose());
      materialsToDispose.forEach((mat) => mat.dispose());
      renderer.dispose();
    };
  }, []);

  const activeCluster = CLUSTERS[activeIdx];

  const scrollPct = Math.round(scrollProgress * 100);

  return (
    <div
      ref={scrollWrapRef}
      className={isScrollMode ? 'relative w-full min-h-[250vh] overflow-x-clip bg-[#07080d]' : 'relative w-full'}
    >
    <section
      ref={containerRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      onKeyDown={handleKeyDown}
      tabIndex={0}
      role="region"
      aria-label="Asymmetric 3D spatial composition"
      className={
        (isScrollMode
          ? 'sticky top-0 h-[calc(100vh-5.5rem)] min-h-[640px] w-full overflow-hidden '
          : 'relative w-full min-h-[640px] md:min-h-[680px] overflow-hidden ') +
        'bg-[#07080d] text-[#f4f2ed] select-none outline-none ' +
        'focus-visible:ring-2 focus-visible:ring-[#e2be53]/80 ' +
        className
      }
    >
      {/* Live WebGL Stage (or precision SVG architectural fallback if context unavailable) */}
      {webglReady ? (
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className="absolute inset-0 w-full h-full z-0 pointer-events-none block"
        />
      ) : (
        <svg
          aria-hidden="true"
          viewBox="0 0 1200 720"
          preserveAspectRatio="xMidYMid slice"
          className="absolute inset-0 w-full h-full z-0 pointer-events-none"
        >
          <defs>
            <radialGradient id="comp391-glow" cx="68%" cy="46%" r="48%">
              <stop offset="0%" stopColor="#e2be53" stopOpacity="0.22" />
              <stop offset="60%" stopColor="#8ea8c8" stopOpacity="0.08" />
              <stop offset="100%" stopColor="#07080d" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="1200" height="720" fill="#07080d" />
          <rect width="1200" height="720" fill="url(#comp391-glow)" />
          <g stroke="#e2be53" strokeOpacity="0.28" fill="none">
            <ellipse cx="780" cy="340" rx="260" ry="110" transform="rotate(-18 780 340)" />
            <ellipse cx="760" cy="355" rx="180" ry="76" transform="rotate(24 760 355)" stroke="#8ea8c8" />
            <polygon points="780,170 890,330 760,470 670,310" strokeWidth="1.5" />
            <rect x="835" y="215" width="78" height="210" transform="rotate(14 874 320)" stroke="#edeae2" />
          </g>
        </svg>
      )}

      {/* Transparent foreground UI layer — keeps 3D canvas unobstructed */}
      <div className={`relative z-10 flex flex-col justify-between p-6 sm:p-10 md:p-12 pointer-events-none ${isScrollMode ? 'h-full' : 'min-h-[640px] md:min-h-[680px]'}`}>
        {/* Top Asymmetric Metadata & Motion Controls */}
        <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3 text-[11px] font-medium tracking-[0.22em] uppercase text-[#b7becd]">
            <span className="inline-flex items-center gap-2 px-3 py-1.5 bg-[#0c0e17]/75 backdrop-blur-md border border-white/10">
              <span
                className="w-2 h-2 rounded-full"
                style={{ backgroundColor: activeCluster.colorHex }}
              />
              <span>
                {isScrollMode ? `SCROLL · ${String(scrollPct).padStart(2, '0')}% · ` : ''}CLUSTER {activeCluster.indexLabel} / 0{CLUSTERS.length}
              </span>
            </span>
            <span className="hidden sm:inline text-[#8f98ab] tabular-nums">
              [{activeCluster.coordsLabel}]
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-between sm:justify-end gap-3 pointer-events-auto">
            <span className="text-[11px] font-bold uppercase tracking-[0.38em] text-[#e2be53]">
              SPATIAL STUDY · 391
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsPaused((p) => !p)}
                aria-pressed={isPaused}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#d6dbe7] bg-[#0c0e17]/75 backdrop-blur-md border border-white/15 hover:border-[#e2be53] hover:text-[#f4f2ed] transition-colors cursor-pointer"
              >
                <span className="inline-block w-1.5 h-1.5 bg-[#e2be53]" />
                {isPaused || reducedMotion ? 'STILL' : 'DRIFT'}
              </button>
              <button
                type="button"
                onClick={resetComposition}
                className="px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#b7becd] bg-[#0c0e17]/75 backdrop-blur-md border border-white/15 hover:border-white/40 hover:text-[#f4f2ed] transition-colors cursor-pointer"
              >
                RESET
              </button>
            </div>
          </div>
        </header>

        {/* Main Asymmetric Content Rail (Left-weighted so 3D sculpture breathes on right) */}
        <div className="my-auto py-8 flex flex-col md:flex-row md:items-end justify-between gap-8">
          <div className="w-full md:max-w-[355px] pointer-events-auto">
            <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-[#8f98ab] mb-2">
              {activeCluster.materialSpec}
            </p>
            <h2 className="text-4xl sm:text-5xl lg:text-[56px] font-black leading-[0.92] tracking-[-0.04em] text-[#f4f2ed] mb-4">
              ASYMMETRY
            </h2>
            <p className="text-sm text-[#c7cddb] leading-relaxed mb-6 max-w-[38ch]">
              {activeCluster.description}
            </p>

            {/* Cluster selector rail */}
            <div
              role="group"
              aria-label="Sculptural cluster selector"
              className="grid grid-cols-2 md:flex md:flex-col gap-2"
            >
              {CLUSTERS.map((cluster, idx) => {
                const selected = idx === activeIdx;
                return (
                  <button
                    key={cluster.id}
                    type="button"
                    onClick={() => setActiveIdx(idx)}
                    aria-pressed={selected}
                    className={
                      'group flex items-center justify-between px-4 py-3 text-left transition-all duration-200 border-y border-r border-white/10 border-l-2 backdrop-blur-md cursor-pointer ' +
                      (selected
                        ? 'bg-[#121522]/85 border-l-[#e2be53] text-[#f4f2ed]'
                        : 'bg-[#0b0d15]/60 border-l-white/10 text-[#b7becd] hover:bg-[#111421]/80 hover:text-[#f4f2ed]')
                    }
                  >
                    <span className="flex items-center gap-3 min-w-0">
                      <span
                        className={
                          'text-[11px] font-bold tabular-nums ' +
                          (selected ? 'text-[#e2be53]' : 'text-[#8f98ab]')
                        }
                      >
                        {cluster.indexLabel}
                      </span>
                      <span className="text-xs font-bold uppercase tracking-[0.2em] truncate">
                        {cluster.label}
                      </span>
                    </span>
                    <span
                      className={
                        'hidden sm:inline text-[11px] font-medium tabular-nums ' +
                        (selected ? 'text-[#d6dbe7]' : 'text-[#8f98ab]')
                      }
                    >
                      {cluster.count} EL
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right/Bottom Asymmetric Action & Telemetry Anchor */}
          <div className="flex flex-col sm:flex-row md:flex-col items-start sm:items-center md:items-end justify-between gap-4 pointer-events-auto">
            <div className="px-4 py-3 bg-[#0c0e17]/70 backdrop-blur-md border border-white/10 text-left md:text-right">
              <div className="text-[10px] font-semibold uppercase tracking-[0.24em] text-[#8f98ab]">
                ACTIVE FORMATION
              </div>
              <div className="text-sm font-bold tracking-[0.14em] text-[#f4f2ed] mt-0.5">
                {activeCluster.label} · {activeCluster.count} POLYHEDRA
              </div>
            </div>

            <button
              type="button"
              onClick={() => setActiveIdx((i) => (i + 1) % CLUSTERS.length)}
              className="px-7 py-3.5 text-xs font-extrabold uppercase tracking-[0.22em] bg-[#e2be53] text-[#07080d] hover:bg-[#f4f2ed] transition-colors duration-200 cursor-pointer"
            >
              NEXT CLUSTER →
            </button>
          </div>
        </div>

        {/* Bottom Keyboard & Interaction Legend */}
        <footer className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-white/10 text-[11px] tracking-[0.14em] uppercase text-[#8f98ab]">
          <span>
            MOVE CURSOR TO ATTRACT · ARROWS / J K CYCLE · 1–4 SELECT · P PAUSE · ESC RESET
          </span>
          <span className="text-[#b7becd]">
            {webglReady ? 'WEBGL ACES · 3-POINT RIG' : 'SVG FALLBACK MODE'}
          </span>
        </footer>

        <span className="sr-only" aria-live="polite">
          Active cluster {activeCluster.label}, {activeCluster.count} elements, {activeCluster.materialSpec}
        </span>
      </div>
    </section>
    </div>
  );
}

export default Comp216AsymmetricComposition;
