import * as React from 'react'
import * as THREE from 'three'

interface COMP_057_MonochromaticSystemCardProps {
  className?: string
  title?: string
  subtitle?: string
  body?: string
  width?: number
  height?: number
  reducedMotion?: boolean
}

// <----INSERT YOUR CARD DESIGN----->
const MONO_THEMES = [
  { id: 'indigo', label: 'Indigo', colorA: 0x06070a, colorB: 0x6366f1 },
  { id: 'mercury', label: 'Mercury', colorA: 0x090b12, colorB: 0xa5b4fc },
  { id: 'cobalt', label: 'Cobalt', colorA: 0x050814, colorB: 0x3b82f6 },
] as const

/**
 * COMP-057 — MonochromaticSystemCard
 * Visual World: Obsidian Indigo / Mercury (#06070A / #6366F1 / #141414)
 * Technique: Single-hue full-bleed Three.js GLSL metaballs + iridescent fresnel halo.
 * Monochromatic isn't flat — deep indigo with mercurial chrome highlights.
 */
// <----INSERT YOUR CARD DESIGN----->
export function COMP_057_MonochromaticSystemCard({
  className = '',
  title = 'Monochromatic Depth',
  subtitle = 'Indigo fresnel · liquid metaballs',
  body = 'Single-hue world — indigo & mercury, interactive GLSL field.',
  width = 430,
  height = 560,
  reducedMotion = false,
}: COMP_057_MonochromaticSystemCardProps = {}) {
  const cardRef = React.useRef<HTMLDivElement>(null)
  const canvasRef = React.useRef<HTMLCanvasElement>(null)
  const [themeIdx, setThemeIdx] = React.useState(0)
  const themeRef = React.useRef(0)

  React.useEffect(() => {
    themeRef.current = themeIdx
  }, [themeIdx])

  React.useEffect(() => {
    const card = cardRef.current
    const canvas = canvasRef.current
    if (!card || !canvas) return

    let disposed = false
    let rafId = 0

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const isMotionReduced = reducedMotion || prefersReduced

    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    renderer.setClearColor(0x06070a, 1)

    const scene = new THREE.Scene()
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)

    const vertexShader = `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = vec4(position.xy, 0.0, 1.0);
      }
    `

    const fragmentShader = `
      precision highp float;
      varying vec2 vUv;
      uniform float uTime;
      uniform vec2 uResolution;
      uniform vec2 uMouse;
      uniform vec3 uColorA;
      uniform vec3 uColorB;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
      }

      void main() {
        float aspect = uResolution.x / max(uResolution.y, 1.0);
        vec2 st = (vUv - 0.5) * vec2(aspect, 1.0);
        vec2 m = uMouse * vec2(aspect, 1.0) * 0.25;
        float t = uTime * 0.55;

        // Three distinct balanced liquid lobes centered in the studio frame
        vec2 c1 = vec2(-0.14 + sin(t * 0.75) * 0.10, 0.08 + cos(t * 0.55) * 0.08);
        vec2 c2 = vec2(0.15 + cos(t * 0.5) * 0.10, 0.02 + sin(t * 0.8) * 0.09);
        vec2 c3 = mix(vec2(0.0, -0.09 + sin(t * 0.65) * 0.06), m, 0.55);

        float f1 = 0.017 / (dot(st - c1, st - c1) + 0.008);
        float f2 = 0.015 / (dot(st - c2, st - c2) + 0.008);
        float f3 = 0.013 / (dot(st - c3, st - c3) + 0.007);
        float field = f1 + f2 + f3;

        float core = smoothstep(1.35, 2.05, field);
        float halo = smoothstep(0.45, 1.35, field);
        float rim = smoothstep(1.15, 1.48, field) * (1.0 - smoothstep(1.48, 1.95, field));
        float spec = smoothstep(2.15, 3.05, field);

        vec3 chrome = mix(uColorB, vec3(0.92, 0.94, 1.0), 0.68);
        vec3 color = mix(uColorA, uColorB * 0.35, halo * 0.75);
        color = mix(color, uColorB * 0.88, core * 0.85);
        color += chrome * (rim * 0.78 + spec * 0.38);

        float grain = (hash(vUv * uResolution + fract(t) * 40.0) - 0.5) * 0.028;
        color += grain;

        gl_FragColor = vec4(max(color, 0.0), 1.0);
      }
    `

    // <----INSERT YOUR SHADER / VISUAL EFFECT----->
    const geometry = new THREE.PlaneGeometry(2, 2)
    const material = new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms: {
        uTime: { value: 0 },
        uResolution: { value: new THREE.Vector2(width, height) },
        uMouse: { value: new THREE.Vector2(0, 0.1) },
        uColorA: { value: new THREE.Color(MONO_THEMES[0].colorA) },
        uColorB: { value: new THREE.Color(MONO_THEMES[0].colorB) },
      },
      depthWrite: false,
      depthTest: false,
    })

    const mesh = new THREE.Mesh(geometry, material)
    scene.add(mesh)

    const resize = () => {
      if (disposed) return
      const w = canvas.clientWidth || width
      const h = canvas.clientHeight || height
      renderer.setSize(w, h, false)
      material.uniforms.uResolution.value.set(w, h)
    }

    resize()
    window.addEventListener('resize', resize)

    const mouse = new THREE.Vector2(0, 0.1)
    const targetMouse = new THREE.Vector2(0, 0.1)
    const onPointerMove = (e: PointerEvent) => {
      const rect = card.getBoundingClientRect()
      targetMouse.set(
        ((e.clientX - rect.left) / (rect.width || 1) - 0.5) * 2,
        -((e.clientY - rect.top) / (rect.height || 1) - 0.5) * 2
      )
    }

    card.addEventListener('pointermove', onPointerMove)

    const start = performance.now()
    const animate = (now: number) => {
      if (disposed || renderer.getContext().isContextLost()) return

      const theme = MONO_THEMES[themeRef.current]
      material.uniforms.uColorA.value.setHex(theme.colorA)
      material.uniforms.uColorB.value.setHex(theme.colorB)

      if (!isMotionReduced) {
        material.uniforms.uTime.value = (now - start) / 1000
        mouse.lerp(targetMouse, 0.08)
      }
      material.uniforms.uMouse.value.copy(mouse)

      renderer.render(scene, camera)

      if (!isMotionReduced) {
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

  return (
    <section
      className={[
        'relative w-full min-h-[680px] flex flex-col items-center justify-center p-6 sm:p-12 overflow-hidden bg-[#040508] text-[#e8eaf6]',
        className,
      ]
        .join(' ')
        .trim()}
      role="region"
      aria-label={`${title} — monochromatic indigo visual system`}
    >
      <div
        ref={cardRef}
        tabIndex={0}
        className="relative rounded-2xl overflow-hidden bg-[#06070a] border border-[#6366f1]/30 shadow-[0_28px_70px_rgba(99,102,241,0.22)]"
        style={{ width: `min(100%, ${width}px)`, height }}
      >
        <canvas
          ref={canvasRef}
          className="absolute inset-0 w-full h-full z-0 block"
          aria-hidden="true"
        />

        {/* Top theme hue switcher */}
        <div className="relative z-10 flex items-center justify-between gap-2 p-4 pointer-events-none">
          <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-[#a5b4fc]">
            HUE · 057
          </span>
          <div className="flex items-center gap-1.5 pointer-events-auto">
            {MONO_THEMES.map((t, idx) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setThemeIdx(idx)}
                aria-pressed={themeIdx === idx}
                className={`px-2.5 py-1 rounded-full text-[11px] font-mono uppercase tracking-wider border transition-colors cursor-pointer ${
                  themeIdx === idx
                    ? 'bg-[#6366f1] text-white border-[#6366f1]'
                    : 'bg-[#06070a]/70 text-[#a5b4fc] border-[#6366f1]/35 hover:border-[#6366f1]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {/* Bottom typography */}
        <div className="absolute bottom-0 inset-x-0 z-10 p-6 bg-gradient-to-t from-[#06070a]/95 via-[#06070a]/65 to-transparent pointer-events-none">
          <h3 className="text-xl font-extrabold tracking-tight text-[#818cf8] mb-1">
            {title}
          </h3>
          <p className="text-sm text-[#e8eaf6]/90 mb-1.5">{subtitle}</p>
          <p className="text-xs text-[#c7d2fe]/70 leading-relaxed">{body}</p>
        </div>
      </div>
    </section>
  )
}

export default COMP_057_MonochromaticSystemCard
