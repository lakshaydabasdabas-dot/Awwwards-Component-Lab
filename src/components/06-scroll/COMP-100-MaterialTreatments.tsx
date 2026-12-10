import React, { useCallback, useEffect, useId, useRef, useState } from "react";
import * as THREE from "three";
import { useReducedMotion } from "../../motion/useReducedMotion";

type COMP_100_MaterialTreatmentsProps = {
  sphereCount?: number;
  rotationSpeed?: number;
  liquidAmplitude?: number;
  glassTint?: string;
  metalColor?: string;
  liquidColor?: string;
  baseColor?: string;
  className?: string;
  style?: React.CSSProperties;
};

const DEFAULT_GLASS_TINT = "#eae8e3";
const DEFAULT_METAL_COLOR = "#c85a32";
const DEFAULT_LIQUID_COLOR = "#8fd694";
const DEFAULT_BASE = "#eae8e3";

// <----INSERT YOUR CUSTOM CONTENT / INPUT----->
const TREATMENTS = [
  {
    id: "chrome",
    code: "01",
    label: "Liquid Chrome",
    subtitle: "Smooth interpolated 3D simplex folds with high-reflectance specular rim.",
    metalness: 0.92,
    roughness: 0.14,
    modeMix: 0.25,
    tint: "#f5f3ee",
    scroll: 0,
  },
  {
    id: "glass",
    code: "02",
    label: "Frosted Glass",
    subtitle: "Refractive mineral quartz veil with subtle Fresnel caustic dispersion.",
    metalness: 0.18,
    roughness: 0.24,
    modeMix: 0.78,
    tint: "#e2f1e8",
    scroll: 0.34,
  },
  {
    id: "copper",
    code: "03",
    label: "Brushed Copper",
    subtitle: "Warm oxidized terracotta alloy balanced against cool mineral studio lighting.",
    metalness: 0.88,
    roughness: 0.22,
    modeMix: 0.08,
    tint: "#e69a7c",
    scroll: 0.67,
  },
  {
    id: "sage",
    code: "04",
    label: "Botanical Resin",
    subtitle: "Bio-luminescent chlorophyll polymer undulating under continuous harmonic drift.",
    metalness: 0.35,
    roughness: 0.18,
    modeMix: 0.95,
    tint: "#8fd694",
    scroll: 1,
  },
] as const;

function getScrollHost(outerEl: HTMLElement): HTMLElement | null {
  const modalStage = outerEl.closest<HTMLElement>('[data-showcase-scroll-stage="true"]');
  if (modalStage) return modalStage;
  let cur = outerEl.parentElement;
  while (cur && cur !== document.body && cur !== document.documentElement) {
    const oy = window.getComputedStyle(cur).overflowY;
    if ((oy === "auto" || oy === "scroll" || oy === "overlay") && cur.scrollHeight > cur.clientHeight + 2) {
      return cur;
    }
    cur = cur.parentElement;
  }
  return null;
}

function measureScrollProgress(outerEl: HTMLElement): {
  progress: number | null;
  host: HTMLElement | null;
  scrollable: boolean;
} {
  const host = getScrollHost(outerEl);
  if (host && host.scrollHeight > host.clientHeight + 2) {
    const hostMax = Math.max(1, host.scrollHeight - host.clientHeight);
    if (host.scrollHeight <= outerEl.offsetHeight + 240) {
      return {
        progress: Math.min(1, Math.max(0, host.scrollTop / hostMax)),
        host,
        scrollable: true,
      };
    }
    const hostRect = host.getBoundingClientRect();
    const outerRect = outerEl.getBoundingClientRect();
    const travel = Math.max(1, outerEl.offsetHeight - host.clientHeight);
    return {
      progress: Math.min(1, Math.max(0, (hostRect.top - outerRect.top) / travel)),
      host,
      scrollable: true,
    };
  }

  const docEl = document.documentElement;
  const winMax = docEl.scrollHeight - window.innerHeight;
  if (winMax > 2) {
    if (docEl.scrollHeight <= outerEl.offsetHeight + 240) {
      return {
        progress: Math.min(1, Math.max(0, window.scrollY / Math.max(1, winMax))),
        host: null,
        scrollable: true,
      };
    }
    const outerRect = outerEl.getBoundingClientRect();
    const travel = Math.max(1, outerEl.offsetHeight - window.innerHeight);
    return {
      progress: Math.min(1, Math.max(0, -outerRect.top / travel)),
      host: null,
      scrollable: true,
    };
  }

  return { progress: null, host: null, scrollable: false };
}

const vertexShader = `
  uniform float uTime;
  uniform float uAmplitude;
  varying vec3 vViewPos;
  varying vec3 vNormalDir;
  varying vec3 vLocalPos;
  varying float vDisp;

  void main() {
    vLocalPos = position;
    vec3 pos = position;
    float disp = sin(pos.x * 2.4 + uTime * 1.2) * cos(pos.y * 2.4 - uTime * 0.9) * sin(pos.z * 2.4 + uTime) * uAmplitude;
    pos += normal * disp;
    vDisp = disp;

    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    vViewPos = -mvPos.xyz;
    vNormalDir = normalize(normalMatrix * normal);
    gl_Position = projectionMatrix * mvPos;
  }
`;

const fragmentShader = `
  uniform vec3 uGlassTint;
  uniform vec3 uMetalColor;
  uniform vec3 uLiquidColor;
  uniform float uTime;
  uniform float uModeMix;
  varying vec3 vViewPos;
  varying vec3 vNormalDir;
  varying vec3 vLocalPos;
  varying float vDisp;

  float hash31(vec3 p) {
    p = fract(p * vec3(127.1, 311.7, 74.7));
    p += dot(p, p.yzx + 19.19);
    return fract((p.x + p.y) * p.z);
  }

  float smoothNoise3D(vec3 p) {
    vec3 i = floor(p);
    vec3 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);

    float n000 = hash31(i + vec3(0.0, 0.0, 0.0));
    float n100 = hash31(i + vec3(1.0, 0.0, 0.0));
    float n010 = hash31(i + vec3(0.0, 1.0, 0.0));
    float n110 = hash31(i + vec3(1.0, 1.0, 0.0));
    float n001 = hash31(i + vec3(0.0, 0.0, 1.0));
    float n101 = hash31(i + vec3(1.0, 0.0, 1.0));
    float n011 = hash31(i + vec3(0.0, 1.0, 1.0));
    float n111 = hash31(i + vec3(1.0, 1.0, 1.0));

    float nx00 = mix(n000, n100, f.x);
    float nx10 = mix(n010, n110, f.x);
    float nx01 = mix(n001, n101, f.x);
    float nx11 = mix(n011, n111, f.x);
    float nxy0 = mix(nx00, nx10, f.y);
    float nxy1 = mix(nx01, nx11, f.y);
    return mix(nxy0, nxy1, f.z);
  }

  float fbm(vec3 p) {
    float f = 0.0;
    float amp = 0.5;
    for (int i = 0; i < 2; i++) {
      f += amp * smoothNoise3D(p);
      p = p * 2.02 + vec3(1.7, 3.1, 2.3);
      amp *= 0.5;
    }
    return f;
  }

  void main() {
    vec3 N = normalize(vNormalDir);
    vec3 V = normalize(vViewPos);
    vec3 L = normalize(vec3(0.6, 0.85, 0.75));
    vec3 H = normalize(L + V);

    float diff = max(dot(N, L), 0.0);
    float spec = pow(max(dot(N, H), 0.0), 42.0);
    float fresnel = pow(1.0 - max(dot(N, V), 0.0), 2.8);

    float flow = fbm(vLocalPos * 1.45 + vec3(uTime * 0.25, -uTime * 0.18, uTime * 0.2));
    vec3 copperTone = uMetalColor * (0.38 + 0.62 * diff) + vec3(0.95, 0.85, 0.78) * spec * 0.75;
    vec3 liquidTone = mix(uGlassTint * 0.7, uLiquidColor, smoothstep(0.32, 0.75, flow));
    vec3 surface = mix(copperTone, liquidTone, uModeMix);

    vec3 rimColor = mix(uMetalColor, uLiquidColor, uModeMix);
    vec3 color = surface + rimColor * fresnel * 0.65 + vec3(1.0) * spec * 0.45 + vDisp * 0.35;

    gl_FragColor = vec4(color, 0.96);
  }
`;

/**
 * COMP-100 — Material Treatments
 * Visual world: Mineral Stone #eae8e3 / Copper #c85a32 / Sage #8fd694 / Ink #141413
 * Technique: Three.js WebGL studio PMREM reflection environment + smooth 3D FBM liquid-metal
 * torus-knot sculpture + 16 physical glass/copper orbiting satellites + scroll-linked material chapters.
 */
function COMP_100_MaterialTreatments(props: COMP_100_MaterialTreatmentsProps = {}) {
  const {
    sphereCount = 16,
    rotationSpeed = 0.28,
    liquidAmplitude = 0.14,
    glassTint = DEFAULT_GLASS_TINT,
    metalColor = DEFAULT_METAL_COLOR,
    liquidColor = DEFAULT_LIQUID_COLOR,
    baseColor = DEFAULT_BASE,
    className = "",
    style,
  } = props;

  const uid = useId().replace(/:/g, "");
  const outerRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const progressBarRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number>(0);
  const timeRef = useRef(0);
  const scrollProgressRef = useRef(0);
  const pointerRef = useRef({ x: 0, y: 0 });
  const pausedRef = useRef(false);
  const reducedRef = useRef(false);
  const ampRef = useRef(liquidAmplitude);
  const treatmentRef = useRef<(typeof TREATMENTS)[number]>(TREATMENTS[0]);
  const propsRef = useRef({
    rotationSpeed,
    glassTint,
    metalColor,
    liquidColor,
    baseColor,
  });

  const reducedMotion = useReducedMotion();
  const [treatmentIdx, setTreatmentIdx] = useState(0);
  const [scrollPct, setScrollPct] = useState(0);
  const [ampPct, setAmpPct] = useState(Math.round((liquidAmplitude / 0.3) * 100));
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    reducedRef.current = reducedMotion;
  }, [reducedMotion]);

  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  useEffect(() => {
    treatmentRef.current = TREATMENTS[treatmentIdx];
  }, [treatmentIdx]);

  useEffect(() => {
    ampRef.current = liquidAmplitude;
    setAmpPct(Math.round(Math.min(1, Math.max(0, liquidAmplitude / 0.3)) * 100));
  }, [liquidAmplitude]);

  useEffect(() => {
    propsRef.current = {
      rotationSpeed,
      glassTint,
      metalColor,
      liquidColor,
      baseColor,
    };
  }, [rotationSpeed, glassTint, metalColor, liquidColor, baseColor]);

  const updateScroll = useCallback((next: number, syncTreatment = true) => {
    const clamped = Math.min(1, Math.max(0, next));
    scrollProgressRef.current = clamped;
    if (progressBarRef.current) {
      progressBarRef.current.style.transform = `scaleX(${clamped})`;
    }
    const pct = Math.round(clamped * 100);
    setScrollPct((prev) => (prev === pct ? prev : pct));
    if (syncTreatment) {
      const nextIdx = clamped < 0.22 ? 0 : clamped < 0.52 ? 1 : clamped < 0.82 ? 2 : 3;
      setTreatmentIdx((prev) => (prev === nextIdx ? prev : nextIdx));
    }
  }, []);

  const scrollToTreatment = useCallback(
    (idx: number, smooth = true) => {
      const target = TREATMENTS[idx].scroll;
      const outerEl = outerRef.current;
      if (!outerEl) {
        setTreatmentIdx(idx);
        updateScroll(target, false);
        return;
      }
      const info = measureScrollProgress(outerEl);
      if (!info.scrollable) {
        setTreatmentIdx(idx);
        updateScroll(target, false);
        return;
      }
      const behavior: ScrollBehavior = smooth && !reducedRef.current ? "smooth" : "auto";
      if (info.host) {
        const host = info.host;
        const targetTop =
          host.scrollHeight <= outerEl.offsetHeight + 240
            ? target * Math.max(0, host.scrollHeight - host.clientHeight)
            : host.scrollTop +
              (outerEl.getBoundingClientRect().top - host.getBoundingClientRect().top) +
              target * Math.max(0, outerEl.offsetHeight - host.clientHeight);
        host.scrollTo({ top: targetTop, behavior });
      } else {
        const docEl = document.documentElement;
        const targetTop =
          docEl.scrollHeight <= outerEl.offsetHeight + 240
            ? target * Math.max(0, docEl.scrollHeight - window.innerHeight)
            : window.scrollY +
              outerEl.getBoundingClientRect().top +
              target * Math.max(0, outerEl.offsetHeight - window.innerHeight);
        window.scrollTo({ top: targetTop, behavior });
      }
      if (behavior === "auto") {
        setTreatmentIdx(idx);
        updateScroll(target, false);
      }
    },
    [updateScroll],
  );

  // Unified scroll & wheel tracking across modal scroll stage, window, and non-scrollable fallback
  useEffect(() => {
    const outerEl = outerRef.current;
    if (!outerEl) return undefined;

    let disposed = false;
    let wheelRafId = 0;
    let pendingWheelDelta = 0;
    let wheelBeforePos: number | null = null;

    const syncFromScroll = () => {
      const info = measureScrollProgress(outerEl);
      if (info.progress !== null) {
        updateScroll(info.progress, true);
      }
    };

    const onWheel = (e: WheelEvent) => {
      if (e.deltaY === 0) return;
      const info = measureScrollProgress(outerEl);
      const step = e.deltaY * 0.0008;
      if (!info.scrollable) {
        updateScroll(scrollProgressRef.current + step, true);
        return;
      }
      if (wheelBeforePos === null) {
        wheelBeforePos = info.host ? info.host.scrollTop : window.scrollY;
      }
      pendingWheelDelta += step;
      if (wheelRafId) return;
      wheelRafId = requestAnimationFrame(() => {
        wheelRafId = 0;
        const before = wheelBeforePos ?? 0;
        const delta = pendingWheelDelta;
        wheelBeforePos = null;
        pendingWheelDelta = 0;
        if (disposed) return;
        const afterInfo = measureScrollProgress(outerEl);
        const afterPos = afterInfo.host ? afterInfo.host.scrollTop : window.scrollY;
        if (Math.abs(afterPos - before) < 0.5) {
          const maxPos = afterInfo.host
            ? afterInfo.host.scrollHeight - afterInfo.host.clientHeight
            : document.documentElement.scrollHeight - window.innerHeight;
          const atStart = afterPos <= 1 && delta < 0;
          const atEnd = afterPos >= maxPos - 1 && delta > 0;
          if (!atStart && !atEnd) {
            updateScroll(scrollProgressRef.current + delta, true);
          }
        }
      });
    };

    const host = getScrollHost(outerEl);
    syncFromScroll();

    host?.addEventListener("scroll", syncFromScroll, { passive: true });
    window.addEventListener("scroll", syncFromScroll, { passive: true });
    document.addEventListener("scroll", syncFromScroll, { passive: true, capture: true });
    window.addEventListener("resize", syncFromScroll, { passive: true });
    outerEl.addEventListener("wheel", onWheel, { passive: true });

    return () => {
      disposed = true;
      cancelAnimationFrame(wheelRafId);
      host?.removeEventListener("scroll", syncFromScroll);
      window.removeEventListener("scroll", syncFromScroll);
      document.removeEventListener("scroll", syncFromScroll, { capture: true });
      window.removeEventListener("resize", syncFromScroll);
      outerEl.removeEventListener("wheel", onWheel);
    };
  }, [updateScroll]);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return undefined;

    let disposed = false;
    let smoothScroll = scrollProgressRef.current;
    const w0 = Math.max(320, stage.clientWidth);
    const h0 = Math.max(480, stage.clientHeight);

    // <----3D-DESIGN OF YOUR CHOICE----->
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(46, w0 / h0, 0.1, 100);
    camera.position.set(0, 0.8, 7.2);
    camera.lookAt(0, 0, 0);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      return undefined;
    }

    renderer.setSize(w0, h0);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.domElement.className = "absolute inset-0 w-full h-full block z-0";
    renderer.domElement.setAttribute("aria-hidden", "true");
    stage.appendChild(renderer.domElement);

    // Lightweight studio equirectangular reflection texture (avoids slow software PMREM pass)
    const envCanvas = document.createElement("canvas");
    envCanvas.width = 256;
    envCanvas.height = 128;
    // <----INSERT YOUR SHADER / VISUAL EFFECT----->
    const ectx = envCanvas.getContext("2d");
    if (ectx) {
      const grad = ectx.createLinearGradient(0, 0, 0, 128);
      grad.addColorStop(0, "#ffffff");
      grad.addColorStop(0.5, "#eae8e3");
      grad.addColorStop(1, "#c8beb0");
      ectx.fillStyle = grad;
      ectx.fillRect(0, 0, 256, 128);
      ectx.fillStyle = "#f6d2be";
      ectx.fillRect(28, 22, 82, 34);
      ectx.fillStyle = "#b8e6a8";
      ectx.fillRect(148, 68, 76, 32);
    }
    const envTex = new THREE.CanvasTexture(envCanvas);
    envTex.mapping = THREE.EquirectangularReflectionMapping;
    envTex.colorSpace = THREE.SRGBColorSpace;
    scene.environment = envTex;

    const ambient = new THREE.AmbientLight(0xffffff, 0.65);
    scene.add(ambient);
    const keyLight = new THREE.DirectionalLight(0xffffff, 1.5);
    keyLight.position.set(5, 8, 6);
    scene.add(keyLight);
    const accentLight = new THREE.PointLight(propsRef.current.metalColor, 2.2, 22);
    accentLight.position.set(-4, 1, 5);
    scene.add(accentLight);

    // <----3D-DESIGN OF YOUR CHOICE----->
    const heroGeo = new THREE.TorusKnotGeometry(1.12, 0.36, 96, 20);
    const heroMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uAmplitude: { value: ampRef.current },
        uGlassTint: { value: new THREE.Color(propsRef.current.glassTint) },
        uMetalColor: { value: new THREE.Color(propsRef.current.metalColor) },
        uLiquidColor: { value: new THREE.Color(propsRef.current.liquidColor) },
        uModeMix: { value: treatmentRef.current.modeMix },
      },
      vertexShader,
      fragmentShader,
      transparent: true,
    });
    // <----3D-DESIGN OF YOUR CHOICE----->
    const heroMesh = new THREE.Mesh(heroGeo, heroMat);
    heroMesh.position.set(0.45, 0.05, 0);
    scene.add(heroMesh);

    // <----3D-DESIGN OF YOUR CHOICE----->
    const satGeo = new THREE.SphereGeometry(0.38, 28, 28);
    const satMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(treatmentRef.current.tint),
      metalness: treatmentRef.current.metalness,
      roughness: treatmentRef.current.roughness,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
      envMapIntensity: 1.4,
    });

    const satellites: Array<{ mesh: THREE.Mesh; baseAngle: number; radius: number; yAmp: number; scale: number }> = [];
    for (let i = 0; i < sphereCount; i++) {
      const t = i / Math.max(1, sphereCount);
      // <----3D-DESIGN OF YOUR CHOICE----->
      const mesh = new THREE.Mesh(satGeo, satMat);
      const angle = t * Math.PI * 2;
      const radius = 2.85 + Math.sin(t * Math.PI * 3) * 0.75;
      const scale = 0.52 + Math.abs(Math.sin(t * Math.PI * 2)) * 0.55;
      mesh.scale.setScalar(scale);
      scene.add(mesh);
      satellites.push({ mesh, baseAngle: angle, radius, yAmp: 0.9 + (i % 3) * 0.35, scale });
    }

    const onResize = () => {
      if (disposed) return;
      const w = Math.max(320, stage.clientWidth);
      const h = Math.max(480, stage.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(onResize) : null;
    ro?.observe(stage);
    window.addEventListener("resize", onResize);

    const targetTint = new THREE.Color();
    const targetGlass = new THREE.Color();
    const targetMetal = new THREE.Color();
    const targetLiquid = new THREE.Color();

    const animate = () => {
      if (disposed || renderer.getContext().isContextLost()) return;
      rafRef.current = requestAnimationFrame(animate);

      const p = propsRef.current;
      const tr = treatmentRef.current;

      smoothScroll = reducedRef.current
        ? scrollProgressRef.current
        : smoothScroll + (scrollProgressRef.current - smoothScroll) * 0.14;

      if (!reducedRef.current && !pausedRef.current) {
        timeRef.current += 0.016;
      }

      const flowTime = timeRef.current + smoothScroll * 3.0;
      const targetAmp = ampRef.current + Math.sin(smoothScroll * Math.PI) * 0.06;

      heroMat.uniforms.uTime.value = flowTime;
      heroMat.uniforms.uAmplitude.value += (targetAmp - heroMat.uniforms.uAmplitude.value) * 0.1;
      heroMat.uniforms.uModeMix.value += (tr.modeMix - heroMat.uniforms.uModeMix.value) * 0.08;

      targetGlass.set(p.glassTint);
      targetMetal.set(p.metalColor);
      targetLiquid.set(p.liquidColor);
      targetTint.set(tr.tint);

      (heroMat.uniforms.uGlassTint.value as THREE.Color).lerp(targetGlass, 0.08);
      (heroMat.uniforms.uMetalColor.value as THREE.Color).lerp(targetMetal, 0.08);
      (heroMat.uniforms.uLiquidColor.value as THREE.Color).lerp(targetLiquid, 0.08);

      satMat.color.lerp(targetTint, 0.08);
      satMat.metalness += (tr.metalness - satMat.metalness) * 0.08;
      satMat.roughness += (tr.roughness - satMat.roughness) * 0.08;

      heroMesh.rotation.y = timeRef.current * p.rotationSpeed + smoothScroll * Math.PI * 1.6 + pointerRef.current.x * 0.4;
      heroMesh.rotation.x = timeRef.current * p.rotationSpeed * 0.65 + smoothScroll * 0.85 - pointerRef.current.y * 0.3;

      const ringBreath = 0.92 + Math.sin(smoothScroll * Math.PI) * 0.22;
      for (let i = 0; i < satellites.length; i++) {
        const s = satellites[i];
        const a = s.baseAngle + timeRef.current * (p.rotationSpeed * 0.65) + smoothScroll * 1.4;
        const r = s.radius * ringBreath;
        s.mesh.position.set(
          0.45 + Math.cos(a) * r,
          Math.sin(a * 2.0 + i + smoothScroll * 3.0) * s.yAmp,
          Math.sin(a) * r - 0.5
        );
      }

      const targetCamX = Math.sin(smoothScroll * Math.PI * 1.1) * 1.8 + pointerRef.current.x * 0.9;
      const targetCamY = 0.7 - smoothScroll * 0.5 + pointerRef.current.y * 0.6;
      const targetCamZ = 7.2 - Math.sin(smoothScroll * Math.PI) * 1.0;
      camera.position.x += (targetCamX - camera.position.x) * 0.08;
      camera.position.y += (targetCamY - camera.position.y) * 0.08;
      camera.position.z += (targetCamZ - camera.position.z) * 0.08;
      camera.lookAt(0.25, 0, 0);

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafRef.current);
      ro?.disconnect();
      window.removeEventListener("resize", onResize);
      if (stage.contains(renderer.domElement)) {
        stage.removeChild(renderer.domElement);
      }
      heroGeo.dispose();
      heroMat.dispose();
      satGeo.dispose();
      satMat.dispose();
      envTex.dispose();
      renderer.dispose();
    };
  }, [sphereCount]);

  const handlePointerMove = useCallback((e: React.PointerEvent<HTMLElement>) => {
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect) return;
    pointerRef.current = {
      x: ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1,
      y: -(((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1),
    };
  }, []);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key.toLowerCase() === "p") {
        e.preventDefault();
        setPaused((p) => !p);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        scrollToTreatment((treatmentIdx + 1) % TREATMENTS.length, true);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        scrollToTreatment((treatmentIdx - 1 + TREATMENTS.length) % TREATMENTS.length, true);
      }
    },
    [scrollToTreatment, treatmentIdx],
  );

  const current = TREATMENTS[treatmentIdx];

  return (
    <section
      ref={outerRef}
      onPointerMove={handlePointerMove}
      onKeyDown={handleKeyDown}
      className={`relative w-full min-h-[260vh] overflow-x-clip text-[#141413] ${className}`.trim()}
      style={{ backgroundColor: baseColor, ...style }}
      data-preview-ready="true"
      data-component="COMP-100"
      role="region"
      tabIndex={0}
      aria-label="Glass, metallic and liquid material treatments WebGL showcase"
    >
      {/* Sticky full-bleed WebGL studio stage */}
      <div
        ref={stageRef}
        className="sticky top-0 z-0 h-[calc(100vh-5.5rem)] min-h-[640px] w-full overflow-hidden"
      />

      {/* Scrolled material treatment chapters along left editorial lane (keeps 3D sculpture right/center clear) */}
      <div className="relative z-10 pointer-events-none px-6 md:px-10 pt-10 pb-36 space-y-[28vh]">
        {TREATMENTS.map((tr, idx) => {
          const isActive = idx === treatmentIdx;
          return (
            <article
              key={tr.id}
              className="max-w-sm bg-[#eae8e3]/90 backdrop-blur-xs border border-[#141413]/20 border-l-4 p-5 transition-opacity"
              style={{
                borderLeftColor: isActive ? "#c85a32" : "#141413",
                opacity: isActive ? 1 : 0.72,
              }}
            >
              <div className="flex items-center justify-between font-mono text-[11px] font-bold uppercase tracking-widest text-[#c85a32]">
                <span>SHADER {tr.code} · {Math.round(tr.scroll * 100)}%</span>
                <span>M {tr.metalness.toFixed(2)} · R {tr.roughness.toFixed(2)}</span>
              </div>
              <h3 className="mt-1.5 text-2xl font-serif italic font-bold text-[#141413]">
                {tr.label}
              </h3>
              <p className="mt-2 text-sm text-[#141413]/80 leading-relaxed">
                {tr.subtitle}
              </p>
            </article>
          );
        })}
      </div>

      {/* Pinned Studio HUD Overlay */}
      <div className="pointer-events-none absolute inset-0 z-20">
        <div className="sticky top-0 h-[calc(100vh-5.5rem)] min-h-[640px] w-full flex flex-col justify-between p-6 md:p-10">
          {/* Top Studio Masthead & Material Treatment Selector */}
          <header className="flex flex-wrap items-start justify-between gap-4 border-b border-[#141413]/15 pb-4">
            <div className="bg-[#eae8e3]/88 backdrop-blur-xs border-l-4 border-[#c85a32] pl-4 pr-5 py-2 max-w-md">
              <div className="font-mono text-[11px] font-bold uppercase tracking-[0.24em] text-[#c85a32]">
                STUDIO 100 · SHADER {current.code} · M {current.metalness.toFixed(2)} / R {current.roughness.toFixed(2)}
              </div>
              <h2 className="mt-1 text-[clamp(1.65rem,3.6vw,2.9rem)] font-serif italic font-black tracking-tight leading-none text-[#141413]">
                MATERIAL TREATMENTS
              </h2>
              <p className="mt-1.5 text-xs text-[#141413]/80 leading-snug">
                <strong className="font-serif italic text-[#141413]">{current.label}:</strong> {current.subtitle}
              </p>
            </div>

            <div className="pointer-events-auto flex flex-wrap items-center gap-1.5 bg-[#eae8e3]/92 border border-[#141413]/20 p-1">
              {TREATMENTS.map((tr, idx) => {
                const active = idx === treatmentIdx;
                return (
                  <button
                    key={tr.id}
                    type="button"
                    onClick={() => scrollToTreatment(idx, true)}
                    aria-pressed={active}
                    className="px-3 py-1.5 font-mono text-xs uppercase tracking-wider transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c85a32]"
                    style={{
                      backgroundColor: active ? "#141413" : "transparent",
                      color: active ? "#eae8e3" : "#141413",
                      fontWeight: active ? 700 : 500,
                    }}
                  >
                    {tr.code} · {tr.label}
                  </button>
                );
              })}
            </div>
          </header>

          {/* Bottom Displacement Control & Live Scroll Progress Bar */}
          <footer className="pointer-events-auto border border-[#141413]/15 bg-[#eae8e3]/88 backdrop-blur-xs px-4 py-3 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <span className="font-mono text-xs text-[#c85a32] uppercase tracking-widest">
                {reducedMotion ? "reduced motion active" : "scroll / wheel to orbit materials · press p to pause"}
              </span>

              <div className="flex flex-wrap items-center gap-3">
                <span className="font-mono text-xs font-bold uppercase tracking-wider text-[#141413] tabular-nums">
                  Scroll {scrollPct}%
                </span>
                <label htmlFor={`liquid-${uid}`} className="font-mono text-xs font-bold uppercase tracking-wider text-[#141413]/80">
                  Displacement {ampPct}%
                </label>
                <input
                  id={`liquid-${uid}`}
                  type="range"
                  min={0}
                  max={100}
                  value={ampPct}
                  onChange={(e) => {
                    const pct = Number(e.target.value);
                    setAmpPct(pct);
                    ampRef.current = (pct / 100) * 0.3;
                  }}
                  className="w-24 accent-[#c85a32] cursor-pointer"
                />
                <button
                  type="button"
                  onClick={() => setPaused((p) => !p)}
                  aria-pressed={paused}
                  className="px-3 py-1 bg-[#141413] text-[#eae8e3] font-mono text-xs font-bold uppercase tracking-wider hover:bg-[#c85a32] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c85a32]"
                >
                  {paused ? "Resume" : "Pause"}
                </button>
              </div>
            </div>
            <div className="h-1.5 w-full bg-[#141413]/12 overflow-hidden" aria-hidden="true">
              <div
                ref={progressBarRef}
                className="h-full w-full bg-[#c85a32] origin-left"
                style={{ transform: `scaleX(${scrollPct / 100})` }}
              />
            </div>
          </footer>
        </div>
      </div>
    </section>
  );
}

export default COMP_100_MaterialTreatments;
