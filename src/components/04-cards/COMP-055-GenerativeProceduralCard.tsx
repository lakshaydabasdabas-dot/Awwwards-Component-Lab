import * as React from 'react'
import * as THREE from 'three'

interface COMP_055_GenerativeProceduralCardProps {
  className?: string
  title?: string
  subtitle?: string
  body?: string
  width?: number
  height?: number
  reducedMotion?: boolean
}

// <----INSERT YOUR CARD DESIGN----->
const FLORA_PRESETS = [
  { id: 'moss', label: 'Moss', colorA: 0x0b1712, colorB: 0x8fd694, displace: 0.45 },
  { id: 'lichen', label: 'Lichen', colorA: 0x0d1b18, colorB: 0x5eead4, displace: 0.65 },
  { id: 'canopy', label: 'Canopy', colorA: 0x101c11, colorB: 0xbef264, displace: 0.32 },
] as const

/**
 * COMP-055 — GenerativeProceduralCard
 * Visual World: Botanical Deep Green (#0B1712 / #8FD694 / #E8EFEA)
 * Technique: Three.js custom GLSL displacement + volumetric grain + Fresnel rim shader.
 * A breathing organic icosahedron that ripples under the pointer inside a framed
 * studio showcase. Zero-prop standalone mount.
 */
// <----INSERT YOUR CARD DESIGN----->
export function COMP_055_GenerativeProceduralCard({
  className = '',
  title = 'Generative Flora',
  subtitle = 'Procedural displacement · volumetric grain',
  body = 'Self-contained WebGL world — interactive botanical shader specimen.',
  width = 430,
  height = 560,
  reducedMotion = false,
}: COMP_055_GenerativeProceduralCardProps = {}) {
  const cardRef = React.useRef<HTMLDivElement>(null)
  const canvasRef = React.useRef<HTMLCanvasElement>(null)
  const [presetIdx, setPresetIdx] = React.useState(0)
  const [wireframe, setWireframe] = React.useState(false)
  const presetRef = React.useRef(0)
  const wireframeRef = React.useRef(false)

  React.useEffect(() => {
    presetRef.current = presetIdx
  }, [presetIdx])

  React.useEffect(() => {
    wireframeRef.current = wireframe
  }, [wireframe])

  React.useEffect(() => {
    const canvas = canvasRef.current
    const card = cardRef.current
    if (!canvas || !card) return

    let disposed = false
    let rafId = 0

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const motion = reducedMotion || prefersReduced

    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    renderer.setClearColor(0x0b1712, 1)

    // <----3D-DESIGN OF YOUR CHOICE----->
    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(46, width / height, 0.1, 50)
    camera.position.z = 4.05

    const resize = () => {
      if (disposed) return
      const w = canvas.clientWidth || width
      const h = canvas.clientHeight || height
      camera.aspect = w / h
      camera.updateProjectionMatrix()
      renderer.setSize(w, h, false)
    }

    const vertexShader = `
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      varying float vDisp;
      uniform float uTime;
      uniform float uDisplace;
      uniform vec2 uPointer;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
          f.y
        );
      }

      void main() {
        vUv = uv;
        vec3 pos = position;
        float n = noise(position.xy * 2.4 + uTime * 0.4);
        float n2 = noise(position.yz * 1.9 - uTime * 0.5);
        float disp = (n + n2 - 1.0) * 0.55;

        float d = distance(position.xy, uPointer * 1.2);
        float ripple = smoothstep(0.95, 0.0, d) * 0.25 * sin(d * 8.0 - uTime * 5.0);
        disp += ripple;

        pos += normal * disp * uDisplace;
        vDisp = disp;

        vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
        vNormalView = normalize(normalMatrix * normal);
        vViewPos = -mvPos.xyz;
        gl_Position = projectionMatrix * mvPos;
      }
    `

    const fragmentShader = `
      precision highp float;
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      varying float vDisp;
      uniform float uTime;
      uniform vec3 uColorA;
      uniform vec3 uColorB;

      float random(vec2 st) {
        return fract(sin(dot(st.xy, vec2(12.9898, 78.233))) * 43758.5453);
      }

      void main() {
        vec3 N = normalize(vNormalView);
        vec3 V = normalize(vViewPos);
        float fresnel = pow(1.0 - clamp(dot(N, V), 0.0, 1.0), 2.4);

        float grad = smoothstep(-0.4, 0.5, vDisp) * 0.75 + 0.15;
        vec3 color = mix(uColorA, uColorB * 0.65, grad);
        color += fresnel * 0.75 * uColorB;

        float grain = (random(vUv * 120.0 + fract(uTime) * 18.0) - 0.5) * 0.045;
        color += grain;

        gl_FragColor = vec4(max(color, 0.0), 1.0);
      }
    `

    // <----3D-DESIGN OF YOUR CHOICE----->
    const geometry = new THREE.IcosahedronGeometry(0.98, 32)
    const material = new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms: {
        uTime: { value: 0 },
        uDisplace: { value: motion ? 0.0 : FLORA_PRESETS[0].displace },
        uPointer: { value: new THREE.Vector2(0, 0) },
        uColorA: { value: new THREE.Color(FLORA_PRESETS[0].colorA) },
        uColorB: { value: new THREE.Color(FLORA_PRESETS[0].colorB) },
      },
      wireframe: false,
    })

    // <----3D-DESIGN OF YOUR CHOICE----->
    const mesh = new THREE.Mesh(geometry, material)
    mesh.position.y = 0.08
    scene.add(mesh)

    resize()
    window.addEventListener('resize', resize)

    const pointer = new THREE.Vector2(0, 0)
    const targetPointer = new THREE.Vector2(0, 0)

    const onPointerMove = (event: PointerEvent) => {
      const rect = canvas.getBoundingClientRect()
      const x = ((event.clientX - rect.left) / (rect.width || 1)) * 2 - 1
      const y = -((event.clientY - rect.top) / (rect.height || 1)) * 2 + 1
      targetPointer.set(x, y)
    }

    card.addEventListener('pointermove', onPointerMove)

    const start = performance.now()
    const animate = (now: number) => {
      if (disposed || renderer.getContext().isContextLost()) return

      const t = (now - start) / 1000
      const active = FLORA_PRESETS[presetRef.current]

      material.wireframe = wireframeRef.current
      material.uniforms.uColorA.value.setHex(active.colorA)
      material.uniforms.uColorB.value.setHex(active.colorB)
      material.uniforms.uDisplace.value = motion ? 0.0 : active.displace

      if (!motion) {
        pointer.lerp(targetPointer, 0.08)
        material.uniforms.uTime.value = t
        mesh.rotation.x = Math.sin(t * 0.45) * 0.35 + 0.15
        mesh.rotation.y = t * 0.32 + pointer.x * 0.4
      }
      material.uniforms.uPointer.value.copy(pointer)

      renderer.render(scene, camera)

      if (!motion) {
        rafId = requestAnimationFrame(animate)
      }
    }

    rafId = requestAnimationFrame(animate)

    return () => {
      disposed = true
      cancelAnimationFrame(rafId)
      card.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('resize', resize)
      scene.remove(mesh)
      geometry.dispose()
      material.dispose()
      renderer.dispose()
    }
  }, [width, height, reducedMotion])

  const activePreset = FLORA_PRESETS[presetIdx]

  return (
    <section
      className={[
        'relative w-full min-h-[680px] flex flex-col items-center justify-center p-6 sm:p-12 overflow-hidden bg-[#07110d] text-[#e8efea]',
        className,
      ]
        .join(' ')
        .trim()}
      role="region"
      aria-label={`${title} — generative botanical showcase`}
    >
      <div
        ref={cardRef}
        tabIndex={0}
        className="relative rounded-2xl overflow-hidden bg-[#0b1712] border border-[#8fd694]/25 shadow-[0_28px_70px_rgba(0,0,0,0.65)]"
        style={{ width: `min(100%, ${width}px)`, height }}
        aria-label={`${title} card`}
      >
        <canvas
          ref={canvasRef}
          className="absolute inset-0 w-full h-full z-0 block"
          aria-hidden="true"
        />

        {/* Top specimen controls */}
        <div className="relative z-10 flex items-center justify-between gap-2 p-4 pointer-events-none">
          <div className="flex items-center gap-1.5 pointer-events-auto">
            {FLORA_PRESETS.map((p, idx) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setPresetIdx(idx)}
                aria-pressed={presetIdx === idx}
                className={`px-2.5 py-1 rounded-full text-[11px] font-mono uppercase tracking-wider border transition-colors cursor-pointer ${
                  presetIdx === idx
                    ? 'bg-[#8fd694] text-[#0b1712] border-[#8fd694] font-bold'
                    : 'bg-[#0b1712]/70 text-[#cdeacf] border-[#8fd694]/30 hover:border-[#8fd694]'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setWireframe((w) => !w)}
            aria-pressed={wireframe}
            className={`px-2.5 py-1 rounded-full text-[11px] font-mono uppercase tracking-wider border transition-colors cursor-pointer pointer-events-auto ${
              wireframe
                ? 'bg-[#8fd694] text-[#0b1712] border-[#8fd694] font-bold'
                : 'bg-[#0b1712]/70 text-[#8fd694] border-[#8fd694]/30 hover:border-[#8fd694]'
            }`}
          >
            {wireframe ? 'Solid' : 'Mesh'}
          </button>
        </div>

        {/* Bottom card metadata */}
        <div className="absolute bottom-0 inset-x-0 z-10 p-6 bg-gradient-to-t from-[#0b1712]/95 via-[#0b1712]/70 to-transparent pointer-events-none">
          <div className="text-[10px] font-mono uppercase tracking-[0.22em] text-[#8fd694]/80 mb-1">
            SPECIMEN · {activePreset.label.toUpperCase()}
          </div>
          <h3 className="text-xl font-bold tracking-tight text-[#8fd694] mb-1">
            {title}
          </h3>
          <p className="text-sm text-[#e8efea]/90 mb-1.5">{subtitle}</p>
          <p className="text-xs text-[#cdeacf]/70 leading-relaxed">{body}</p>
        </div>
      </div>
    </section>
  )
}

export default COMP_055_GenerativeProceduralCard
