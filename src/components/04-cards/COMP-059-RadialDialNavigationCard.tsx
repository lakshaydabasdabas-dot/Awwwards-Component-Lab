import * as React from 'react'

interface COMP_059_RadialDialNavigationCardProps {
  className?: string
  title?: string
  subtitle?: string
  body?: string
  width?: number
  height?: number
  reducedMotion?: boolean
}

// <----INSERT YOUR NAV LINKS----->
const NAV_ITEMS = [
  { label: 'Home', value: '/', summary: 'Overview & kinetic exhibition index' },
  { label: 'Work', value: '/work', summary: 'Selected interactive craft case studies' },
  { label: 'Studio', value: '/studio', summary: 'Creative technology & shader lab' },
  { label: 'About', value: '/about', summary: 'Design engineering principles' },
  { label: 'Contact', value: '/contact', summary: 'Commissions & studio inquiries' },
] as const

/**
 * COMP-059 — RadialDialNavigationCard
 * Visual World: Bauhaus Cream / Cobalt (#FFFDF7 / #2563EB / #141414)
 * Technique: Canvas 2D radial dial navigation with spring-rotated orbiting nodes,
 * pointer click/hover selection, ARIA live region, full keyboard support.
 */
// <----INSERT YOUR CARD DESIGN----->
export function COMP_059_RadialDialNavigationCard({
  className = '',
  title = 'Radial Dial',
  subtitle = 'Spring-rotated orbiting nodes · keyboard navigable',
  body = 'Experimental navigation canvas — click any node or use arrow keys.',
  width = 430,
  height = 560,
  reducedMotion = false,
}: COMP_059_RadialDialNavigationCardProps = {}) {
  const cardRef = React.useRef<HTMLDivElement>(null)
  const canvasRef = React.useRef<HTMLCanvasElement>(null)
  const [activeIndex, setActiveIndex] = React.useState(0)
  const activeIndexRef = React.useRef(0)

  React.useEffect(() => {
    activeIndexRef.current = activeIndex
  }, [activeIndex])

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

    let dialAngle = -Math.PI / 2
    let targetAngle = -Math.PI / 2
    const nodePositions: Array<{ x: number; y: number }> = NAV_ITEMS.map(() => ({ x: 0, y: 0 }))

    const getDialMetrics = () => ({
      cx: cw * 0.5,
      cy: ch * 0.54,
      radius: Math.min(cw, ch) * 0.27,
    })

    const onPointerMove = (event: PointerEvent) => {
      if (isMotionReduced) return
      const rect = canvas.getBoundingClientRect()
      const px = event.clientX - rect.left
      const py = event.clientY - rect.top
      const { cx, cy } = getDialMetrics()
      const pointerAngle = Math.atan2(py - cy, px - cx)
      const activeOffset = (activeIndexRef.current * Math.PI * 2) / NAV_ITEMS.length
      targetAngle = pointerAngle * 0.25 - Math.PI / 2 - activeOffset
    }

    const onPointerDown = (event: PointerEvent) => {
      const rect = canvas.getBoundingClientRect()
      const px = event.clientX - rect.left
      const py = event.clientY - rect.top
      for (let i = 0; i < nodePositions.length; i++) {
        if (Math.hypot(px - nodePositions[i].x, py - nodePositions[i].y) < 28) {
          setActiveIndex(i)
          break
        }
      }
    }

    canvas.addEventListener('pointermove', onPointerMove)
    canvas.addEventListener('pointerdown', onPointerDown)

    const draw = () => {
      if (disposed) return
      const { cx, cy, radius } = getDialMetrics()
      const active = activeIndexRef.current
      const desiredBase = -Math.PI / 2 - (active * Math.PI * 2) / NAV_ITEMS.length

      if (isMotionReduced) {
        dialAngle = desiredBase
      } else {
        let diff = desiredBase - dialAngle
        while (diff > Math.PI) diff -= Math.PI * 2
        while (diff < -Math.PI) diff += Math.PI * 2
        dialAngle += diff * 0.1 + (targetAngle - desiredBase) * 0.015
      }

      ctx.fillStyle = '#fffdf7'
      ctx.fillRect(0, 0, cw, ch)

      // Outer & inner orbital rings
      ctx.beginPath()
      ctx.arc(cx, cy, radius, 0, Math.PI * 2)
      ctx.strokeStyle = 'rgba(37, 99, 235, 0.18)'
      ctx.lineWidth = 2
      ctx.stroke()

      ctx.beginPath()
      ctx.arc(cx, cy, radius * 0.56, 0, Math.PI * 2)
      ctx.strokeStyle = 'rgba(20, 20, 20, 0.08)'
      ctx.lineWidth = 1
      ctx.stroke()

      // Indicator line to active node
      const activeAngle = dialAngle + (active * Math.PI * 2) / NAV_ITEMS.length
      const ax = cx + Math.cos(activeAngle) * radius
      const ay = cy + Math.sin(activeAngle) * radius
      ctx.beginPath()
      ctx.moveTo(cx, cy)
      ctx.lineTo(ax, ay)
      ctx.strokeStyle = 'rgba(37, 99, 235, 0.45)'
      ctx.lineWidth = 1.5
      ctx.stroke()

      // Orbiting nodes
      for (let i = 0; i < NAV_ITEMS.length; i++) {
        const nodeAngle = dialAngle + (i * Math.PI * 2) / NAV_ITEMS.length
        const nx = cx + Math.cos(nodeAngle) * radius
        const ny = cy + Math.sin(nodeAngle) * radius
        nodePositions[i] = { x: nx, y: ny }
        const isActive = i === active

        if (isActive) {
          ctx.fillStyle = 'rgba(37, 99, 235, 0.16)'
          ctx.beginPath()
          ctx.arc(nx, ny, 20, 0, Math.PI * 2)
          ctx.fill()
        }

        ctx.fillStyle = isActive ? '#2563eb' : '#141414'
        ctx.beginPath()
        ctx.arc(nx, ny, isActive ? 7.5 : 4.5, 0, Math.PI * 2)
        ctx.fill()

        const labelX = cx + Math.cos(nodeAngle) * (radius + 26)
        const labelY = cy + Math.sin(nodeAngle) * (radius + 26)
        ctx.fillStyle = isActive ? '#2563eb' : 'rgba(20, 20, 20, 0.65)'
        ctx.font = isActive ? '700 11px Inter, system-ui, sans-serif' : '600 10px Inter, system-ui, sans-serif'
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillText(NAV_ITEMS[i].label.toUpperCase(), labelX, labelY)
      }

      // Center pivot
      ctx.fillStyle = '#2563eb'
      ctx.beginPath()
      ctx.arc(cx, cy, 6, 0, Math.PI * 2)
      ctx.fill()

      if (!isMotionReduced) {
        rafId = requestAnimationFrame(draw)
      }
    }

    draw()

    return () => {
      disposed = true
      cancelAnimationFrame(rafId)
      canvas.removeEventListener('pointermove', onPointerMove)
      canvas.removeEventListener('pointerdown', onPointerDown)
      window.removeEventListener('resize', syncSize)
    }
  }, [width, height, reducedMotion])

  const activeItem = NAV_ITEMS[activeIndex]

  return (
    <section
      className={[
        'relative w-full min-h-[680px] flex flex-col items-center justify-center p-6 sm:p-12 overflow-hidden bg-[#f4efe4] text-[#141414]',
        className,
      ]
        .join(' ')
        .trim()}
      role="region"
      aria-label={`${title} — experimental radial dial navigation showcase`}
    >
      <div
        ref={cardRef}
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
            e.preventDefault()
            setActiveIndex((i) => (i + 1) % NAV_ITEMS.length)
          } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
            e.preventDefault()
            setActiveIndex((i) => (i - 1 + NAV_ITEMS.length) % NAV_ITEMS.length)
          }
        }}
        className="relative rounded-2xl overflow-hidden bg-[#fffdf7] border border-[#2563eb]/20 shadow-[0_24px_60px_-12px_rgba(37,99,235,0.16)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563eb]"
        style={{ width: `min(100%, ${width}px)`, height }}
        aria-label={`${title} dial — use arrow keys to navigate`}
      >
        <canvas
          ref={canvasRef}
          className="absolute inset-0 w-full h-full z-0 block cursor-pointer"
        />

        <span role="status" aria-live="polite" className="sr-only">
          {`Selected: ${activeItem.label} (${activeItem.value})`}
        </span>

        {/* Header clear of orbital circle */}
        <div className="relative z-10 px-6 pt-5 text-center pointer-events-none">
          <h3 className="text-xl font-extrabold tracking-tight text-[#2563eb] mb-1">
            {title}
          </h3>
          <p className="text-xs text-[#141414]/75 mb-0.5">{subtitle}</p>
          <p className="text-[11px] text-[#141414]/55">{body}</p>
        </div>

        {/* Bottom accessible route strip & node buttons */}
        <div className="absolute bottom-4 inset-x-4 z-10 flex flex-col gap-2.5 bg-[#fffdf7]/90 backdrop-blur-xs p-3 rounded-xl border border-[#2563eb]/15">
          <div className="flex items-center justify-between text-xs font-mono">
            <span className="font-bold text-[#2563eb]">{activeItem.value}</span>
            <span className="text-[#141414]/75 truncate ml-2">{activeItem.summary}</span>
          </div>
          <div className="flex flex-wrap justify-center gap-1.5">
            {NAV_ITEMS.map((item, idx) => (
              <button
                key={item.label}
                type="button"
                onClick={() => setActiveIndex(idx)}
                className={`px-2.5 py-1 rounded-full text-[11px] font-mono uppercase tracking-wider border transition-colors cursor-pointer ${
                  activeIndex === idx
                    ? 'bg-[#2563eb] text-white border-[#2563eb] font-bold'
                    : 'bg-white text-[#141414]/80 border-[#141414]/15 hover:border-[#2563eb]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}

export default COMP_059_RadialDialNavigationCard
