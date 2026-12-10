import * as React from 'react'

interface COMP_058_HighContrastTypographyCardProps {
  className?: string
  title?: string
  subtitle?: string
  body?: string
  width?: number
  height?: number
  reducedMotion?: boolean
}

// <----INSERT YOUR CARD DESIGN----->
const SCALE_MODES = [
  { id: 'display', label: 'Display', tracking: '-0.04em', weight: 900 },
  { id: 'editorial', label: 'Editorial', tracking: '-0.015em', weight: 700 },
  { id: 'mono', label: 'Tracked', tracking: '0.06em', weight: 800 },
] as const

/**
 * COMP-058 — HighContrastTypographyCard
 * Visual World: Swiss Ivory / Vermilion (#F5F3EE / #FF3B00 / #111111)
 * Technique: clamp() variable-width optical editorial typography +
 * Canvas 2D kinetic vermilion underline sweep & optical crosshairs that track pointer.
 */
// <----INSERT YOUR CARD DESIGN----->
export function COMP_058_HighContrastTypographyCard({
  className = '',
  title = 'Editorial Contrast',
  subtitle = 'Vermilion underline sweep · optical scale',
  body = 'Variable-width typography with clamp() and a kinetic vermilion sweep.',
  width = 430,
  height = 560,
  reducedMotion = false,
}: COMP_058_HighContrastTypographyCardProps = {}) {
  const cardRef = React.useRef<HTMLDivElement>(null)
  const canvasRef = React.useRef<HTMLCanvasElement>(null)
  const [scaleIdx, setScaleIdx] = React.useState(0)
  const scaleRef = React.useRef(0)

  React.useEffect(() => {
    scaleRef.current = scaleIdx
  }, [scaleIdx])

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

    const syncSize = () => {
      if (disposed) return
      const rect = canvas.getBoundingClientRect()
      cw = rect.width || width
      ch = rect.height || height
      canvas.width = Math.round(cw * dpr)
      canvas.height = Math.round(ch * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }

    syncSize()
    window.addEventListener('resize', syncSize)

    const pointer = { x: cw * 0.5, y: ch * 0.62, active: false }
    let smoothX = cw * 0.5

    const onPointerMove = (event: PointerEvent) => {
      const rect = canvas.getBoundingClientRect()
      pointer.x = event.clientX - rect.left
      pointer.y = event.clientY - rect.top
      pointer.active = true
    }

    const onPointerLeave = () => {
      pointer.active = false
    }

    card.addEventListener('pointermove', onPointerMove)
    card.addEventListener('pointerleave', onPointerLeave)

    const start = performance.now()
    const draw = (now: number) => {
      if (disposed) return
      const t = (now - start) / 1000

      ctx.fillStyle = '#f5f3ee'
      ctx.fillRect(0, 0, cw, ch)

      // Subtle architectural baseline rules
      ctx.strokeStyle = 'rgba(17, 17, 17, 0.06)'
      ctx.lineWidth = 1
      ctx.beginPath()
      for (let y = 48; y < ch; y += 48) {
        ctx.moveTo(0, y + 0.5)
        ctx.lineTo(cw, y + 0.5)
      }
      ctx.stroke()

      const targetX = pointer.active
        ? pointer.x
        : cw * (0.5 + (isMotionReduced ? 0 : Math.sin(t * 1.1) * 0.28))
      smoothX += (targetX - smoothX) * (isMotionReduced ? 1 : 0.14)

      const lineY = ch * 0.71
      const normX = Math.max(0.06, Math.min(0.94, smoothX / cw))
      const modeBoost = 1 + scaleRef.current * 0.6

      // Optical cap-height / baseline Swiss grid ticks
      ctx.strokeStyle = 'rgba(17, 17, 17, 0.12)'
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.moveTo(28, ch * 0.66)
      ctx.lineTo(cw - 28, ch * 0.66)
      ctx.moveTo(28, ch * 0.75)
      ctx.lineTo(cw - 28, ch * 0.75)
      ctx.moveTo(smoothX, ch * 0.63)
      ctx.lineTo(smoothX, ch * 0.76)
      ctx.stroke()

      // Kinetic vermilion underline sweep peaking at pointer X
      const gradient = ctx.createLinearGradient(28, lineY, cw - 28, lineY)
      gradient.addColorStop(0, 'rgba(255, 59, 0, 0.12)')
      gradient.addColorStop(Math.max(0, normX - 0.18), 'rgba(255, 59, 0, 0.45)')
      gradient.addColorStop(normX, '#ff3b00')
      gradient.addColorStop(Math.min(1, normX + 0.18), 'rgba(255, 59, 0, 0.45)')
      gradient.addColorStop(1, 'rgba(255, 59, 0, 0.12)')

      ctx.beginPath()
      ctx.moveTo(28, lineY)
      ctx.lineTo(cw - 28, lineY)
      ctx.strokeStyle = gradient
      ctx.lineWidth = (pointer.active ? 4.5 : 3) * (0.85 + modeBoost * 0.15)
      ctx.stroke()

      // Optical vermilion registration loupe
      ctx.strokeStyle = 'rgba(255, 59, 0, 0.45)'
      ctx.lineWidth = 1.5
      ctx.beginPath()
      ctx.arc(smoothX, lineY, pointer.active ? 15 : 10, 0, Math.PI * 2)
      ctx.stroke()

      ctx.fillStyle = '#ff3b00'
      ctx.beginPath()
      ctx.arc(smoothX, lineY, 3.5, 0, Math.PI * 2)
      ctx.fill()

      // Lower optical measure rule
      ctx.fillStyle = '#111111'
      ctx.fillRect(28, ch * 0.78, (cw - 56) * normX, 3)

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

  const activeScale = SCALE_MODES[scaleIdx]

  return (
    <section
      className={[
        'relative w-full min-h-[680px] flex flex-col items-center justify-center p-6 sm:p-12 overflow-hidden bg-[#eae5dc] text-[#111111]',
        className,
      ]
        .join(' ')
        .trim()}
      role="region"
      aria-label={`${title} — high-contrast editorial typography`}
    >
      <div
        ref={cardRef}
        tabIndex={0}
        className="relative rounded-2xl overflow-hidden bg-[#f5f3ee] border border-[#111111]/15 shadow-[0_28px_70px_-14px_rgba(255,59,0,0.16)]"
        style={{ width: `min(100%, ${width}px)`, height }}
      >
        <canvas
          ref={canvasRef}
          className="absolute inset-0 w-full h-full z-0 block"
          aria-hidden="true"
        />

        {/* Foreground typography cleanly above canvas */}
        <div className="relative z-10 flex h-full flex-col justify-between p-7 pointer-events-none">
          <div>
            <div className="flex items-center justify-between gap-2 mb-5">
              <span className="text-[11px] font-mono font-bold uppercase tracking-[0.2em] text-[#ff3b00]">
                SPECIMEN · 058
              </span>
              <span className="text-[11px] font-mono uppercase tracking-wider text-[#111111]/65">
                {activeScale.label}
              </span>
            </div>

            <h3
              className="text-[clamp(1.75rem,4vw,2.6rem)] leading-[1.02] text-[#111111] mb-3 transition-all duration-200"
              style={{
                fontWeight: activeScale.weight,
                letterSpacing: activeScale.tracking,
              }}
            >
              {title}
            </h3>

            <p className="text-sm sm:text-base font-medium text-[#111111]/85 mb-2.5">
              {subtitle}
            </p>

            <p className="text-xs sm:text-sm text-[#111111]/70 leading-relaxed max-w-[90%]">
              {body}
            </p>
          </div>

          {/* Swiss optical specimen centerpiece */}
          <div className="mt-5 mb-auto py-3.5 flex items-end justify-between border-y border-[#111111]/12">
            <div>
              <div className="text-[10px] font-mono uppercase tracking-[0.22em] text-[#ff3b00] mb-1">
                OPTICAL GLYPH · CLAMP()
              </div>
              <div
                className="font-serif text-[5.25rem] leading-[0.82] text-[#111111] select-none transition-all duration-200"
                style={{
                  fontWeight: activeScale.weight,
                  letterSpacing: activeScale.tracking,
                }}
              >
                Aa
              </div>
            </div>
            <div className="text-right font-mono space-y-1 text-[10px] uppercase tracking-widest text-[#111111]/70">
              <div>WT {activeScale.weight}</div>
              <div>TRK {activeScale.tracking}</div>
              <div className="text-[#ff3b00] font-bold">AXIS 100%</div>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 pt-4">
            <div className="flex items-center gap-1.5 pointer-events-auto">
              {SCALE_MODES.map((m, idx) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setScaleIdx(idx)}
                  aria-pressed={scaleIdx === idx}
                  className={`px-3 py-1.5 rounded-none border text-[11px] font-mono uppercase tracking-wider transition-colors cursor-pointer ${
                    scaleIdx === idx
                      ? 'bg-[#111111] text-[#f5f3ee] border-[#111111] font-bold'
                      : 'bg-[#f5f3ee]/90 text-[#111111] border-[#111111]/30 hover:border-[#ff3b00]'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
            <span className="text-[11px] font-mono text-[#ff3b00] font-bold">
              {activeScale.tracking}
            </span>
          </div>
        </div>
      </div>
    </section>
  )
}

export default COMP_058_HighContrastTypographyCard
