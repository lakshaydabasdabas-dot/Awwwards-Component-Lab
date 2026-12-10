/**
 * src/lib/three-base.ts
 * Shared Three.js scaffolding for museum-grade Awwwards components.
 * Provides a ready-to-mount renderer/scene/camera, pointer tracking,
 * resize handling, animation loop and clean unmount.
 *
 * Rules honoured: instant mount (no loading state), no external assets,
 * GLSL-ready uniforms, hook-safe (all hooks at top-level of the caller).
 */
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

export interface ThreeBaseProps {
  /** Container element (mounted by the caller). */
  container: HTMLElement;
  /** Pixel ratio cap for performance. */
  pixelRatio?: number;
  /** Clear color as THREE.ColorRepresentation. */
  clearColor?: THREE.ColorRepresentation;
  /** Enable OrbitControls. */
  controls?: boolean;
  /** Fov / near / far for the perspective camera. */
  fov?: number;
  near?: number;
  far?: number;
}

export interface ThreeBase {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  renderer: THREE.WebGLRenderer;
  controls: OrbitControls | null;
  clock: THREE.Clock;
  pointer: THREE.Vector2;
  size: { width: number; height: number };
  /**
   * Register a per-frame callback. Returns an unsubscribe function.
   */
  onFrame: (cb: (elapsed: number, delta: number) => void) => () => void;
  /**
   * Dispose renderer, controls, listeners.
   */
  dispose: () => void;
}

/** Normalised pointer in [-1, 1] range, updated on move. */
const pointer = new THREE.Vector2();
const raycaster = new THREE.Raycaster();

export function createThreeBase(props: ThreeBaseProps): ThreeBase {
  const {
    container,
    pixelRatio = Math.min(window.devicePixelRatio, 2),
    clearColor = 0x000000,
    controls = false,
    fov = 45,
    near = 0.1,
    far = 100,
  } = props;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(clearColor);

  const camera = new THREE.PerspectiveCamera(fov, container.clientWidth / Math.max(container.clientHeight, 1), near, far);
  camera.position.set(0, 0, 3);

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(pixelRatio);
  renderer.setSize(container.clientWidth, Math.max(container.clientHeight, 1));
  renderer.setClearColor(new THREE.Color(clearColor));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  container.appendChild(renderer.domElement);

  const ctrl = controls ? new OrbitControls(camera, renderer.domElement) : null;
  if (ctrl) {
    ctrl.enableDamping = true;
    ctrl.dampingFactor = 0.05;
    ctrl.enablePan = false;
    ctrl.minDistance = 1;
    ctrl.maxDistance = 12;
  }

  const clock = new THREE.Clock();

  const size = { width: container.clientWidth, height: container.clientHeight };

  const frameCbs: Set<(elapsed: number, delta: number) => void> = new Set();
  let rafId: number | null = null;

  function onPointerMove(event: MouseEvent | TouchEvent) {
    let clientX = 0;
    let clientY = 0;
    if (event.type === 'touchmove' || event.type === 'touchstart') {
      const t = (event as TouchEvent).touches[0];
      clientX = t.clientX;
      clientY = t.clientY;
    } else {
      clientX = (event as MouseEvent).clientX;
      clientY = (event as MouseEvent).clientY;
    }
    const rect = container.getBoundingClientRect();
    pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
  }

  function onResize() {
    const w = container.clientWidth;
    const h = Math.max(container.clientHeight, 1);
    size.width = w;
    size.height = h;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  }

  window.addEventListener('resize', onResize, { passive: true });
  container.addEventListener('pointermove', onPointerMove, { passive: true });
  container.addEventListener('touchmove', onPointerMove, { passive: true });

  let isDisposed = false;

  function loop() {
    if (isDisposed) return;
    rafId = requestAnimationFrame(loop);
    const elapsed = clock.getElapsedTime();
    const delta = clock.getDelta();
    // update raycaster with normalised pointer
    raycaster.setFromCamera(pointer, camera);
    for (const cb of frameCbs) cb(elapsed, delta);
    if (ctrl) ctrl.update();
    renderer.render(scene, camera);
  }
  rafId = requestAnimationFrame(loop);

  function onFrame(cb: (elapsed: number, delta: number) => void) {
    frameCbs.add(cb);
    return () => frameCbs.delete(cb);
  }

  function dispose() {
    if (isDisposed) return;
    isDisposed = true;
    if (rafId !== null) cancelAnimationFrame(rafId);
    window.removeEventListener('resize', onResize);
    container.removeEventListener('pointermove', onPointerMove);
    container.removeEventListener('touchmove', onPointerMove);
    frameCbs.clear();
    if (ctrl) ctrl.dispose();
    renderer.dispose();
    // do not remove domElement automatically — caller controls lifetime
  }

  return { scene, camera, renderer, controls: ctrl, clock, pointer, size, onFrame, dispose };
}

/** Helper: build a full-screen quad material from GLSL snippets. */
export function createShaderMaterial(options: {
  uniforms: Record<string, THREE.IUniform<any>>;
  vertexShader?: string;
  fragmentShader: string;
  transparent?: boolean;
  depthWrite?: boolean;
  blending?: THREE.Blending;
}): THREE.ShaderMaterial {
  const vs = options.vertexShader || `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `;
  return new THREE.ShaderMaterial({
    uniforms: options.uniforms,
    vertexShader: vs,
    fragmentShader: options.fragmentShader,
    transparent: options.transparent ?? true,
    depthWrite: options.depthWrite ?? false,
    blending: options.blending ?? THREE.AdditiveBlending,
  });
}

/** Helper: build a plane geometry sized to cover the camera frustum at depth z. */
export function createFrustumPlane(camera: THREE.Camera, z: number): THREE.Mesh {
  const persp = camera as THREE.PerspectiveCamera;
  const fov = persp.fov * (Math.PI / 180);
  const height = 2 * Math.tan(fov / 2) * Math.abs(z);
  const aspect = persp.aspect;
  const width = height * aspect;
  const geo = new THREE.PlaneGeometry(width, height, 32, 32);
  const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.z = z;
  return mesh;
}
