import * as React from 'react'

interface COMP_056_AsymmetricCompositionCardProps {
  className?: string
  title?: string
  subtitle?: string
  body?: string
  width?: number
  height?: number
  reducedMotion?: boolean
}

/**
 * COMP-056 — AsymmetricCompositionCard
 * Visual World: Editorial Bone / Burgundy (#F6F1E7 / #8B2635 / #111111)
 * Technique: Canvas 2D golden-ratio node web + magnetic spring pointer choreography
 * + decorative spiral path + interactive composition modes inside a full showcase stage.
 */
// <----INSERT YOUR CARD DESIGN----->
export function COMP_056_AsymmetricCompositionCard({
  className = '',
  title = 'Asymmetric Grid',
  subtitle = 'Golden-ratio nodes · magnetic pointer choreography',
  body = 'A deliberate editorial composition — every node, edge, and spiral is placed by the golden ratio, never symmetrical.',
  width = 430,
  height = 560,
  reducedMotion = false,
}: COMP_056_AsymmetricCompositionCardProps = {}) {
  const cardRef = React.useRef<HTMLDivElement>(null)
  const canvasRef = React.useRef<HTMLCanvasElement>(null)
  const [spiralActive, setSpiralActive] = React.useState(true)
  const [magnetStrength, setMagnetStrength] = React.useState<'gentle' | 'strong'>('gentle')
  const spiralRef = React.useRef(true)
  const magnetRef = React.useRef<'gentle' | 'strong'>('gentle')

  React.useEffect(() => {
    spiralRef.current = spiralActive
  }, [spiralActive])

  React.useEffect(() => {
    magnetRef.current = magnetStrength
  }, [magnetStrength])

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

    const anchorsNorm = [
      { x: 0.78, y: 0.36 },
      { x: 0.90, y: 0.48 },
      { x: 0.22, y: 0.56 },
      { x: 0.82, y: 0.70 },
      { x: 0.52, y: 0.50 },
      { x: 0.16, y: 0.76 },
      { x: 0.92, y: 0.60 },
      { x: 0.36, y: 0.44 },
      { x: 0.68, y: 0.40 },
      { x: 0.14, y: 0.84 },
      { x: 0.86, y: 0.83 },
      { x: 0.55, y: 0.75 },
      { x: 0.42, y: 0.63 },
      { x: 0.62, y: 0.84 },
    ]

    const nodes = anchorsNorm.map((a, i) => ({
      id: i,
      x: a.x * cw,
      y: a.y * ch,
      ox: a.x * cw,
      oy: a.y * ch,
      vx: 0,
      vy: 0,
      radius: 3 + (i % 4) * 1.6,
      angle: (i / anchorsNorm.length) * Math.PI * 2,
    }))

    const syncSize = () => {
      if (disposed) return
      const rect = canvas.getBoundingClientRect()
      cw = rect.width || width
      ch = rect.height || height
      canvas.width = Math.round(cw * dpr)
      canvas.height = Math.round(ch * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      nodes.forEach((n, i) => {
        n.ox = anchorsNorm[i].x * cw
        n.oy = anchorsNorm[i].y * ch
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

    const draw = () => {
      if (disposed) return

      ctx.fillStyle = '#f6f1e7'
      ctx.fillRect(0, 0, cw, ch)

      // Golden-ratio grid hairlines
      ctx.strokeStyle = 'rgba(139, 38, 53, 0.06)'
      ctx.lineWidth = 1
      ctx.beginPath()
      for (const n of nodes) {
        ctx.moveTo(n.ox, 0)
        ctx.lineTo(n.ox, ch)
        ctx.moveTo(0, n.oy)
        ctx.lineTo(cw, n.oy)
      }
      ctx.stroke()

      // Decorative golden spiral in lower-right architectural zone
      if (spiralRef.current) {
        ctx.beginPath()
        ctx.strokeStyle = 'rgba(139, 38, 53, 0.2)'
        ctx.lineWidth = 1.6
        let spiralAngle = 0
        let spiralRadius = 4
        const cx = cw * 0.54
        const cy = ch * 0.64
        for (let s = 0; s < 360; s += 2) {
          spiralAngle += 0.16
          spiralRadius += 0.95
          const sx = cx + Math.cos(spiralAngle) * spiralRadius * 0.06
          const sy = cy + Math.sin(spiralAngle) * spiralRadius * 0.06
          if (s === 0) ctx.moveTo(sx, sy)
          else ctx.lineTo(sx, sy)
        }
        ctx.stroke()
      }

      // Magnetic spring physics
      if (!isMotionReduced) {
        const spring = 0.12
        const friction = 0.86
        const magnet = magnetRef.current === 'strong' ? 1.15 : 0.6
        for (const n of nodes) {
          const dx = pointer.x - n.x
          const dy = pointer.y - n.y
          const dist = Math.hypot(dx, dy)
          n.vx += (n.ox - n.x) * spring
          n.vy += (n.oy - n.y) * spring
          if (dist < 150 && dist > 0.5) {
            n.vx += (dx / dist) * magnet
            n.vy += (dy / dist) * magnet
          }
          n.vx *= friction
          n.vy *= friction
          n.x += n.vx
          n.y += n.vy
        }
      }

      // Connecting edges
      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          const a = nodes[i]
          const b = nodes[j]
          const d = Math.hypot(a.x - b.x, a.y - b.y)
          if (d < 220) {
            const alpha = 0.34 * (1 - d / 220)
            ctx.beginPath()
            ctx.moveTo(a.x, a.y)
            ctx.lineTo(b.x, b.y)
            ctx.strokeStyle = `rgba(139, 38, 53, ${alpha})`
            ctx.lineWidth = 0.6 + (1 - d / 220) * 1.8
            ctx.lineCap = 'round'
            ctx.stroke()
          }
        }
      }

      // Nodes & orbital satellites
      for (const n of nodes) {
        ctx.fillStyle = 'rgba(139, 38, 53, 0.22)'
        ctx.beginPath()
        ctx.arc(n.x, n.y, n.radius * 1.9, 0, Math.PI * 2)
        ctx.fill()

        ctx.fillStyle = '#8b2635'
        ctx.beginPath()
        ctx.arc(n.x, n.y, n.radius * 0.72, 0, Math.PI * 2)
        ctx.fill()

        if (!isMotionReduced) {
          n.angle += 0.02 + n.id * 0.004
          const ox = Math.cos(n.angle) * (n.radius + 4)
          const oy = Math.sin(n.angle) * (n.radius + 4)
          ctx.beginPath()
          ctx.arc(n.x + ox, n.y + oy, 1.8, 0, Math.PI * 2)
          ctx.fillStyle = 'rgba(139, 38, 53, 0.55)'
          ctx.fill()
        }
      }

      if (!isMotionReduced) {
        rafId = requestAnimationFrame(draw)
      }
    }

    draw()

    return () => {
      disposed = true
      cancelAnimationFrame(rafId)
      card.removeEventListener('pointermove', onPointerMove)
      card.removeEventListener('pointerleave', onPointerLeave)
      window.removeEventListener('resize', syncSize)
    }
  }, [width, height, reducedMotion])

  return (
    <section
      className={[
        'relative w-full min-h-[680px] flex flex-col items-center justify-center p-6 sm:p-12 overflow-hidden bg-[#efe8da] text-[#111111]',
        className,
      ]
        .join(' ')
        .trim()}
      role="region"
      aria-label={`${title} — asymmetric composition showcase`}
    >
      <div
        ref={cardRef}
        tabIndex={0}
        className="relative rounded-[20px] overflow-hidden bg-[#f6f1e7] border border-[#8b2635]/20 shadow-[0_32px_80px_-16px_rgba(139,38,53,0.18)]"
        style={{ width: `min(100%, ${width}px)`, height }}
      >
        <canvas
          ref={canvasRef}
          className="absolute inset-0 w-full h-full z-0 block"
          aria-hidden="true"
        />

        {/* Upper editorial header plate with clean readability backing */}
        <div className="relative z-10 p-6 bg-gradient-to-b from-[#f6f1e7]/95 via-[#f6f1e7]/90 to-transparent pointer-events-none">
          <p className="text-[11px] font-mono font-bold tracking-[0.18em] uppercase text-[#8b2635] mb-1.5">
            Editorial composition · φ 1.618
          </p>
          <h3 className="text-2xl sm:text-3xl font-black tracking-tight text-[#111111] leading-tight mb-1.5">
            {title}
          </h3>
          <p className="text-sm font-semibold text-[#111111]/85 mb-2">{subtitle}</p>
          <p className="text-xs text-[#3b2f2f]/85 leading-relaxed max-w-[90%]">{body}</p>
        </div>

        {/* Bottom interactive controls */}
        <div className="absolute bottom-4 inset-x-4 z-10 flex items-center justify-between gap-2 pointer-events-none">
          <button
            type="button"
            onClick={() => setSpiralActive((s) => !s)}
            aria-pressed={spiralActive}
            className={`px-3 py-1.5 rounded-full text-[11px] font-mono uppercase tracking-wider border transition-colors cursor-pointer pointer-events-auto ${
              spiralActive
                ? 'bg-[#8b2635] text-[#f6f1e7] border-[#8b2635]'
                : 'bg-[#f6f1e7]/90 text-[#8b2635] border-[#8b2635]/35'
            }`}
          >
            Spiral: {spiralActive ? 'ON' : 'OFF'}
          </button>

          <button
            type="button"
            onClick={() => setMagnetStrength((m) => (m === 'gentle' ? 'strong' : 'gentle'))}
            className="px-3 py-1.5 rounded-full text-[11px] font-mono uppercase tracking-wider border border-[#8b2635]/35 bg-[#f6f1e7]/90 text-[#8b2635] hover:border-[#8b2635] cursor-pointer pointer-events-auto"
          >
            Pull: {magnetStrength}
          </button>
        </div>
      </div>
    </section>
  )
}

export default COMP_056_AsymmetricCompositionCard
