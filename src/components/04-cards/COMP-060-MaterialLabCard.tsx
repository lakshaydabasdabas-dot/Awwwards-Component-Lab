import * as React from 'react'

interface COMP_060_MaterialLabCardProps {
  className?: string
  title?: string
  subtitle?: string
  body?: string
  width?: number
  height?: number
  reducedMotion?: boolean
}

// <----INSERT YOUR FORM INPUTS----->
const MATERIALS = [
  { id: 'copper', button: 'Copper', label: 'Liquid Copper', rgb: [200, 90, 50], hex: '#c85a32' },
  { id: 'brass', button: 'Brass', label: 'Brushed Brass', rgb: [184, 134, 48], hex: '#b88630' },
  { id: 'obsidian', button: 'Graphite', label: 'Graphite', rgb: [52, 50, 46], hex: '#34322e' },
] as const

/**
 * COMP-060 — MaterialLabCard
 * Visual World: Mineral Stone (#EAE8E3 / #C85A32 / #141413)
 * Technique: Canvas 2D liquid copper droplet simulation + frosted glass +
 * brushed-metal header band with interactive material specimen switcher.
 */
// <----INSERT YOUR CARD DESIGN----->
export function COMP_060_MaterialLabCard({
  className = '',
  title = 'Material Lab',
  subtitle = 'Liquid copper · frosted glass · brushed metal',
  body = 'Procedural liquid surface tension study — move pointer to part droplets.',
  width = 430,
  height = 560,
  reducedMotion = false,
}: COMP_060_MaterialLabCardProps = {}) {
  const cardRef = React.useRef<HTMLDivElement>(null)
  const canvasRef = React.useRef<HTMLCanvasElement>(null)
  const [materialIdx, setMaterialIdx] = React.useState(0)
  const materialRef = React.useRef(0)

  React.useEffect(() => {
    materialRef.current = materialIdx
  }, [materialIdx])

  React.useEffect(() => {
    const card = cardRef.current
    const canvas = canvasRef.current
    if (!card || !canvas) return

    // <----INSERT YOUR CARD DESIGN----->
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let disposed = false
    let rafId = 0

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const isMotionReduced = reducedMotion || prefersReduced
    const dpr = Math.min(window.devicePixelRatio || 1, 2)

    let cw = width
    let ch = height

    // Static brushed-metal grain streaks (no per-frame flicker)
    const streaks = Array.from({ length: 18 }, (_, i) => ({
      x: ((i * 53) % 100) / 100,
      y: 8 + (i % 9) * 6,
      len: 70 + (i % 5) * 35,
    }))

    const dropletSeeds = [
      { rx: 0.0, ry: -0.02, r: 44, phase: 0.0 },
      { rx: -0.19, ry: -0.08, r: 22, phase: 1.1 },
      { rx: 0.21, ry: -0.05, r: 19, phase: 2.0 },
      { rx: -0.14, ry: 0.09, r: 15, phase: 3.1 },
      { rx: 0.16, ry: 0.09, r: 25, phase: 4.0 },
      { rx: 0.02, ry: -0.13, r: 12, phase: 4.9 },
      { rx: -0.25, ry: 0.02, r: 10, phase: 5.7 },
    ]
    const activeSeeds = isMotionReduced ? dropletSeeds.slice(0, 5) : dropletSeeds
    const droplets = activeSeeds.map((seed) => ({
      ...seed,
      x: cw * (0.5 + seed.rx),
      y: ch * (0.43 + seed.ry),
      ox: cw * (0.5 + seed.rx),
      oy: ch * (0.43 + seed.ry),
      vx: 0,
      vy: 0,
      radius: seed.r,
    }))

    const syncSize = () => {
      if (disposed) return
      const rect = canvas.getBoundingClientRect()
      cw = rect.width || width
      ch = rect.height || height
      canvas.width = Math.round(cw * dpr)
      canvas.height = Math.round(ch * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      droplets.forEach((d) => {
        d.ox = cw * (0.5 + d.rx)
        d.oy = ch * (0.43 + d.ry)
      })
    }

    syncSize()
    window.addEventListener('resize', syncSize)

    const pointer = { x: -9999, y: -9999 }
    const onPointerMove = (event: PointerEvent) => {
      const rect = canvas.getBoundingClientRect()
      pointer.x = event.clientX - rect.left
      pointer.y = event.clientY - rect.top
    }
    const onPointerLeave = () => {
      pointer.x = -9999
      pointer.y = -9999
    }

    card.addEventListener('pointermove', onPointerMove)
    card.addEventListener('pointerleave', onPointerLeave)

    const start = performance.now()
    const draw = (now: number) => {
      if (disposed) return
      const time = (now - start) / 1000
      const mat = MATERIALS[materialRef.current]
      const [r, g, b] = mat.rgb

      // Mineral stone substrate
      ctx.fillStyle = '#eae8e3'
      ctx.fillRect(0, 0, cw, ch)

      // Brushed-metal top band
      const bandGrad = ctx.createLinearGradient(0, 0, 0, 68)
      bandGrad.addColorStop(0, '#dcd7cd')
      bandGrad.addColorStop(0.5, '#c8c2b5')
      bandGrad.addColorStop(1, '#ded9cf')
      ctx.fillStyle = bandGrad
      ctx.fillRect(0, 0, cw, 68)

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.4)'
      ctx.lineWidth = 1
      ctx.beginPath()
      for (const s of streaks) {
        const sx = s.x * cw
        ctx.moveTo(sx, s.y)
        ctx.lineTo(sx + s.len, s.y)
      }
      ctx.stroke()

      // Liquid metallic droplets
      for (const d of droplets) {
        if (!isMotionReduced) {
          d.vx += (d.ox - d.x) * 0.08
          d.vy += (d.oy - d.y) * 0.08
          const dx = pointer.x - d.x
          const dy = pointer.y - d.y
          const dist = Math.hypot(dx, dy)
          if (dist < 150 && dist > 0.5) {
            const repulse = ((150 - dist) / 150) * 1.4
            d.vx -= (dx / dist) * repulse
            d.vy -= (dy / dist) * repulse
          }
          d.vx *= 0.88
          d.vy *= 0.88
          d.x += d.vx
          d.y += d.vy + Math.sin(time * 1.6 + d.phase) * 0.35
        }

        // Crisp liquid-metal meniscus fill + contact shadow + specular glint (zero per-frame gradient)
        ctx.fillStyle = `rgba(${r}, ${g}, ${b}, 0.16)`
        ctx.beginPath()
        ctx.arc(d.x + 2, d.y + 4, d.radius * 1.06, 0, Math.PI * 2)
        ctx.fill()

        ctx.fillStyle = `rgba(${r}, ${g}, ${b}, 0.88)`
        ctx.beginPath()
        ctx.arc(d.x, d.y, d.radius, 0, Math.PI * 2)
        ctx.fill()

        ctx.fillStyle = `rgba(${Math.min(255, r + 52)}, ${Math.min(255, g + 42)}, ${Math.min(255, b + 32)}, 0.55)`
        ctx.beginPath()
        ctx.arc(d.x - d.radius * 0.14, d.y - d.radius * 0.14, d.radius * 0.68, 0, Math.PI * 2)
        ctx.fill()

        ctx.fillStyle = 'rgba(255, 255, 255, 0.7)'
        ctx.beginPath()
        ctx.arc(d.x - d.radius * 0.34, d.y - d.radius * 0.34, Math.max(2, d.radius * 0.18), 0, Math.PI * 2)
        ctx.fill()
      }

      if (!isMotionReduced) {
        rafId = requestAnimationFrame(draw)
      }
    }

    rafId = requestAnimationFrame(draw)

    return () => {
      disposed = true
      cancelAnimationFrame(rafId)
      card.removeEventListener('pointermove', onPointerMove)
      card.removeEventListener('pointerleave', onPointerLeave)
      window.removeEventListener('resize', syncSize)
    }
  }, [width, height, reducedMotion])

  const activeMaterial = MATERIALS[materialIdx]

  return (
    <section
      className={[
        'relative w-full min-h-[680px] flex flex-col items-center justify-center p-6 sm:p-12 overflow-hidden bg-[#dfdbd1] text-[#141413]',
        className,
      ]
        .join(' ')
        .trim()}
      role="region"
      aria-label={`${title} — material lab liquid copper study`}
    >
      <div
        ref={cardRef}
        tabIndex={0}
        className="relative rounded-2xl overflow-hidden bg-[#eae8e3] border border-[#141413]/15 shadow-[0_28px_70px_-14px_rgba(200,90,50,0.2)]"
        style={{ width: `min(100%, ${width}px)`, height }}
      >
        <canvas
          ref={canvasRef}
          className="absolute inset-0 w-full h-full z-0 block"
          aria-hidden="true"
        />

        {/* Top brushed-metal specimen header */}
        <div className="relative z-10 flex items-center justify-between px-5 h-[68px] pointer-events-none">
          <span className="text-[11px] font-mono font-bold uppercase tracking-[0.2em] text-[#141413]">
            LAB · 060
          </span>
          <div className="flex items-center gap-1.5 pointer-events-auto">
            {MATERIALS.map((m, idx) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setMaterialIdx(idx)}
                aria-pressed={materialIdx === idx}
                className={`px-2.5 py-1 rounded-full text-[10px] font-mono uppercase tracking-wider border transition-colors cursor-pointer ${
                  materialIdx === idx
                    ? 'bg-[#141413] text-[#eae8e3] border-[#141413]'
                    : 'bg-[#eae8e3]/80 text-[#141413] border-[#141413]/25 hover:border-[#c85a32]'
                }`}
              >
                {m.button}
              </button>
            ))}
          </div>
        </div>

        {/* Bottom frosted glass panel — real DOM layer above canvas */}
        <div className="absolute bottom-5 inset-x-5 z-10 p-5 rounded-xl bg-[#eae8e3]/75 backdrop-blur-md border border-[#141413]/12 shadow-sm pointer-events-none">
          <div
            className="text-[10px] font-mono font-bold uppercase tracking-[0.2em] mb-1"
            style={{ color: activeMaterial.hex }}
          >
            {activeMaterial.label}
          </div>
          <h3
            className="text-xl font-extrabold tracking-tight mb-1"
            style={{ color: activeMaterial.hex }}
          >
            {title}
          </h3>
          <p className="text-sm text-[#141413]/80 mb-1.5">{subtitle}</p>
          <p className="text-xs text-[#141413]/65 leading-relaxed">{body}</p>
        </div>
      </div>
    </section>
  )
}

export default COMP_060_MaterialLabCard
