import { useEffect, useRef } from 'react'
import { useLocation } from 'react-router'

const anchors = Array.from({ length: 8 }, (_, i) => i / 7 - 0.5)

function strandsAt(x: number, y: number) {
  let nearest: { button: Element; rect: DOMRect } | undefined
  let reach = 140
  for (const button of document.querySelectorAll(':is(button, a):is(.primary, .secondary)')) {
    if (button.matches(':disabled, [aria-disabled="true"]')) continue
    const rect = button.getBoundingClientRect()
    if (!rect.width || !rect.height || rect.bottom < 0 || rect.top > window.innerHeight) continue
    const dx = Math.max(rect.left - x, 0, x - rect.right)
    const dy = Math.max(rect.top - y, 0, y - rect.bottom)
    const distance = Math.hypot(dx, dy)
    if (!distance) return
    if (distance < reach) {
      nearest = { button, rect }
      reach = distance
    }
  }
  if (!nearest) return

  // Anchor the strands to the facing edge so they never cover the label.
  const { left, right, top, bottom, width, height } = nearest.rect
  const vertical = Math.max(top - y, y - bottom) >= Math.max(left - x, x - right)
  const edge = vertical ? (y < top ? top : bottom) : x < left ? left : right
  const span = vertical ? Math.min(width * 0.65, 160) : height - 10
  const center = vertical
    ? Math.max(left + span / 2 + 10, Math.min(right - span / 2 - 10, x))
    : top + height / 2
  const paths = anchors.map((offset, i) => {
    const anchor = center + offset * span
    const ax = vertical ? anchor : edge
    const ay = vertical ? edge : anchor
    const tipX = vertical ? x + offset * 10 : x
    const tipY = vertical ? y : y + offset * 10
    const bend = Math.sin(i * 1.3) * Math.min(vertical ? 6 : 1.5, reach / 5)
    const cx = (ax + tipX) / 2 + (vertical ? bend : 0)
    const cy = (ay + tipY) / 2 + (vertical ? 0 : bend)
    return `M${ax} ${ay} Q${cx} ${cy} ${tipX} ${tipY}`
  })
  const style = getComputedStyle(nearest.button)
  return { paths, color: style.backgroundColor, contrast: style.color, vertical }
}

export function StoreMotion() {
  const overlay = useRef<SVGSVGElement>(null)
  const { pathname } = useLocation()

  useEffect(() => {
    const svg = overlay.current!
    const dot = svg.querySelector('circle')!
    const strands = svg.querySelector('g')!
    const lines = strands.querySelectorAll('path')
    let frame = 0
    let lastTime = 0
    let targetX = 0
    let targetY = 0
    let x = 0
    let y = 0

    function hide() {
      cancelAnimationFrame(frame)
      frame = 0
      svg.style.visibility = 'hidden'
    }

    function follow(time: number) {
      // Keep the same trailing motion at different refresh rates.
      const elapsed = Math.max(0, time - lastTime)
      lastTime = time
      const step = 1 - Math.exp(-elapsed / 80)
      x += (targetX - x) * step
      y += (targetY - y) * step
      if (Math.hypot(targetX - x, targetY - y) < 0.5) {
        x = targetX
        y = targetY
        frame = 0
      } else {
        frame = requestAnimationFrame(follow)
      }
      const connection = strandsAt(x, y)
      if (connection) {
        strands.style.display = ''
        strands.style.setProperty('--wire', connection.color)
        strands.style.setProperty('--label', connection.contrast)
        strands.style.setProperty('--thickness', connection.vertical ? '4px' : '3px')
        connection.paths.forEach((path, i) => {
          lines[i * 2].setAttribute('d', path)
          lines[i * 2 + 1].setAttribute('d', path)
        })
      } else {
        strands.style.display = 'none'
      }
      dot.setAttribute('cx', String(x))
      dot.setAttribute('cy', String(y))
      svg.style.visibility = 'visible'
    }

    function move(event: PointerEvent) {
      if (event.pointerType !== 'mouse') return hide()
      targetX = event.clientX
      targetY = event.clientY
      if (frame) return
      if (svg.style.visibility !== 'visible') {
        x = targetX
        y = targetY
      }
      lastTime = performance.now()
      frame = requestAnimationFrame(follow)
    }

    function refresh() {
      if (!frame && svg.style.visibility === 'visible') frame = requestAnimationFrame(follow)
    }

    document.addEventListener('pointermove', move)
    document.addEventListener('pointerleave', hide)
    window.addEventListener('blur', hide)
    window.addEventListener('scroll', refresh, true)
    window.addEventListener('resize', refresh)
    return () => {
      hide()
      document.removeEventListener('pointermove', move)
      document.removeEventListener('pointerleave', hide)
      window.removeEventListener('blur', hide)
      window.removeEventListener('scroll', refresh, true)
      window.removeEventListener('resize', refresh)
    }
  }, [pathname])

  return (
    <svg ref={overlay} className="store-pointer" aria-hidden="true" focusable="false">
      <g fill="none" strokeLinecap="round">
        {anchors.map((anchor) => (
          <g key={anchor}>
            <path className="wire-edge" />
            <path className="wire-core" />
          </g>
        ))}
      </g>
      <circle r="6" fill="currentColor" stroke="white" strokeWidth="1.5" />
    </svg>
  )
}
