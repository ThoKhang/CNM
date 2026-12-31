import { ArrowDown, ArrowLeft, ArrowRight, ArrowUpRight, Box, Pause, Play } from 'lucide-react'
import { useEffect, useRef, useState, type PointerEvent, type Touch, type TouchEvent } from 'react'
import { Link } from 'react-router'
import { scrollBehavior } from '../../components/storeMotion'
import { bikeSpecs } from './bikeSpecs'
import type { ProductData } from './productSelection'
import { formatPrice, previewBike } from './sample'

export type Banner = {
  tieu_de: [string, string]
  anh: string
  danh_muc: string
  mo_hinh: string
  nhan: string
  mo_ta_anh: string
}

const descriptions: Record<string, string> = {
  'aero-r1': 'Cùng Aero R1 Carbon chinh phục những con đèo và bứt tốc trên đường bằng.',
  'ridge-x3': 'Băng qua đường đất và những khúc cua giữa rừng cùng Ridge X3 Trail.',
  'terra-g2': 'Từ đường nhựa đến lối mòn rải sỏi, đi xa hơn cùng Terra G2 Gravel.',
}

export const twoDigits = (n: number) => String(n).padStart(2, '0')

export function useSlideSwipe(move: (step: number) => void) {
  const start = useRef<Touch | null>(null)
  return {
    onTouchStart(event: TouchEvent) {
      start.current = event.touches.length === 1 ? event.touches[0] : null
    },
    onTouchCancel() { start.current = null },
    onTouchEnd(event: TouchEvent) {
      const first = start.current
      start.current = null
      if (!first) return
      const last = event.changedTouches[0]
      const dx = first.clientX - last.clientX
      if (Math.abs(dx) > Math.max(48, Math.abs(first.clientY - last.clientY))) move(Math.sign(dx))
    },
  }
}

export function Arrows({ label, move }: { label: string; move: (step: number) => void }) {
  return (
    <div className="slide-nav">
      <button aria-label={label + ' trước'} onClick={() => move(-1)}><ArrowLeft /></button>
      <button aria-label={label + ' tiếp theo'} onClick={() => move(1)}><ArrowRight /></button>
    </div>
  )
}

function CoverPrice({ product }: { product: ProductData }) {
  const active = product.bien_the.filter(sku => sku.trang_thai_ban && sku.so_luong_ton > 0)
  if (!active.length) return null
  const lowest = active.reduce((best, sku) => sku.gia_ban < best.gia_ban ? sku : best)
  const details = bikeSpecs(product, lowest)
  return (
    <Link className="cover-price" to={'/san-pham/' + product.duong_dan_tinh + '?ma_bien_the=' + lowest.ma_bien_the}
      aria-label={product.ten_san_pham + ' từ ' + formatPrice(lowest.gia_ban)}>
      <strong>Từ {formatPrice(lowest.gia_ban)}</strong>
      {details && <span>{details}</span>}
    </Link>
  )
}

export function Cover({ rides, products }: { rides: Banner[]; products: ProductData[] }) {
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  const [inView, setInView] = useState(false)
  const section = useRef<HTMLElement>(null)
  const active = index % rides.length
  const ride = rides[active]
  const preview = previewBike(ride.mo_hinh)
  const product = products.find(p => p.duong_dan_tinh === ride.mo_hinh)
  const many = rides.length > 1

  // Dùng chính thời gian chạy của thanh tiến trình để chuyển ảnh.
  useEffect(() => {
    let visible = false
    const sync = () => setInView(visible && !document.hidden)
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.intersectionRatio >= .35
      sync()
    }, { threshold: .35 })
    observer.observe(section.current!)
    document.addEventListener('visibilitychange', sync)
    return () => {
      observer.disconnect()
      document.removeEventListener('visibilitychange', sync)
    }
  }, [])

  function choose(next: number) {
    setPaused(true)
    setIndex((next + rides.length) % rides.length)
  }

  const swipe = useSlideSwipe(step => choose(active + step))

  function pan(event: PointerEvent<HTMLElement>) {
    if (event.pointerType !== 'mouse' || !window.matchMedia('(min-width: 961px) and (prefers-reduced-motion: no-preference)').matches) return
    const bounds = event.currentTarget.getBoundingClientRect()
    const x = (event.clientX - bounds.left) / bounds.width - .5
    const y = (event.clientY - bounds.top) / bounds.height - .5
    event.currentTarget.style.setProperty('--shift', `translate3d(${-x * 16}px, ${-y * 12}px, 0)`)
  }

  return (
    <section ref={section} className="cover" aria-label="Bộ sưu tập nổi bật" aria-roledescription="Trình chiếu"
      onPointerMove={pan} onPointerLeave={e => e.currentTarget.style.removeProperty('--shift')}
      {...(many && swipe)}
      onFocusCapture={e => { if (e.target.matches(':focus-visible:not(.slide-toggle)')) setPaused(true) }}>
      <div className="cover-backdrop" data-playing={inView && !paused}>
        {rides.map((item, i) => (
          <img key={item.anh} className={'cover-art' + (active === i ? ' is-current' : '')}
            data-bike={item.mo_hinh}
            src={item.anh} onError={e => { e.currentTarget.hidden = true }}
            alt={item.mo_ta_anh} aria-hidden={active !== i} fetchPriority={i === 0 ? 'high' : 'low'} />
        ))}
        <img className="cover-ambient" src={ride.anh} alt="" aria-hidden="true" />
      </div>
      <div className="container cover-inner">
        <div aria-live={paused ? 'polite' : 'off'} aria-atomic="true">
          <div className="cover-text" key={ride.mo_hinh}>
            <p className="kicker">{ride.nhan}</p>
            <h1>{ride.tieu_de.map((line, i) => <span key={line}><span>{i ? ' ' : ''}{line}</span></span>)}</h1>
            <p className="cover-description">{descriptions[ride.mo_hinh] ?? ride.mo_ta_anh}</p>
            {product && <CoverPrice product={product} />}
            <div className="cover-links">
              <Link className="cta" to={'/xe-dap?' + new URLSearchParams({ danh_muc: ride.danh_muc })}>
                Xem dòng xe <ArrowUpRight size={19} />
              </Link>
              {preview?.wheel && (
                <Link className="text-link" to={'/xe-3d/' + preview.id}>
                  <Box size={19} /> Xem xe 3D
                </Link>
              )}
            </div>
          </div>
        </div>
        <div className="cover-foot">
          {many && <div className="slides">
            <span>{twoDigits(active + 1)}</span>
            <div className="slide-track">
              {rides.map((item, i) => (
                <button key={item.mo_hinh} aria-pressed={active === i} aria-label={'Xem ' + item.nhan}
                  onClick={() => choose(i)} />
              ))}
              <i key={ride.mo_hinh} aria-hidden="true" data-playing={inView && !paused}
                style={{ width: 100 / rides.length + '%', left: active * 100 / rides.length + '%' }}
                onAnimationEnd={() => { if (inView && !paused) setIndex((active + 1) % rides.length) }} />
            </div>
            <span>{twoDigits(rides.length)}</span>
            <button className="slide-toggle" aria-label={paused ? 'Tiếp tục trình chiếu' : 'Tạm dừng trình chiếu'}
              onClick={() => setPaused(!paused)}>{paused ? <Play size={16} /> : <Pause size={16} />}</button>
            <Arrows label="Ảnh" move={step => choose(active + step)} />
          </div>}
          <button className="cover-down" onClick={() => document.getElementById('dong-xe')?.scrollIntoView({ behavior: scrollBehavior() })}>
            Khám phá dòng xe <ArrowDown size={18} />
          </button>
        </div>
      </div>
    </section>
  )
}
