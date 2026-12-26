import { useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, ArrowUpRight, Box } from 'lucide-react'
import { Link, Navigate, useSearchParams } from 'react-router'
import { ProductCard } from './ShopPanels'
import { featuredBikes, categories } from './sample'
import { Studio } from '../studio/Showroom'
import { Story } from './About'
import './home.css'

const rides = [
  {
    title: ['Bứt phá', 'mọi giới hạn.'],
    art: 'summit.webp',
    bike: 'aero-r1',
    type: 0,
    line: 'Xe đạp đường trường',
    alt: 'Tay đua áo xanh trên cung đường đèo lúc bình minh',
  },
  {
    title: ['Làm chủ', 'đường mòn.'],
    art: 'rider.jpg',
    bike: 'ridge-x3',
    type: 1,
    line: 'Xe đạp địa hình',
    alt: 'Vượt đường núi gồ ghề trong nắng cuối ngày',
  },
  {
    title: ['Rời phố,', 'tìm tự do.'],
    art: 'expedition.webp',
    bike: 'terra-g2',
    type: 3,
    line: 'Xe đạp Gravel',
    alt: 'Đạp xe trên đường sỏi qua thảo nguyên',
  },
]
const collections = ['race.jpg', 'trail.jpg', 'urban.jpg', 'expedition.webp']

function Cover() {
  const [current, setCurrent] = useState(0)
  const start = useRef<{ x: number; y: number } | null>(null)
  const ride = rides[current]
  const move = (step: number) => setCurrent((i) => (i + step + rides.length) % rides.length)
  return (
    <section
      className="cover"
      aria-label="Bộ sưu tập nổi bật"
      aria-roledescription="Trình chiếu"
      onTouchStart={(event) => {
        const touch = event.touches[0]
        start.current = event.touches.length === 1 ? { x: touch.clientX, y: touch.clientY } : null
      }}
      onTouchEnd={(event) => {
        if (!start.current) return
        const { clientX, clientY } = event.changedTouches[0]
        const delta = clientX - start.current.x
        const vertical = clientY - start.current.y
        start.current = null
        if (Math.abs(delta) > Math.max(60, Math.abs(vertical))) move(delta < 0 ? 1 : -1)
      }}
    >
      {rides.map((item, i) => (
        <img
          key={item.art}
          className={'cover-art' + (current === i ? ' is-current' : '')}
          src={'/images/' + item.art}
          alt={item.alt}
          aria-hidden={current !== i}
          fetchPriority={i === 0 ? 'high' : 'low'}
        />
      ))}
      <div className="container cover-inner">
        <div key={ride.bike} className="cover-text" aria-live="polite">
          <p className="kicker">{ride.line}</p>
          <h1>
            {ride.title[0]}
            <br />
            {ride.title[1]}
          </h1>
          <div className="cover-links">
            <Link className="cta" to={'/xe-dap?danh_muc=' + categories[ride.type].slug}>
              Khám phá xe <ArrowUpRight size={20} />
            </Link>
            <Link className="cta glass" to={'/xe-3d/' + ride.bike}>
              <Box size={20} /> Xem xe 3D
            </Link>
          </div>
        </div>
        <div className="cover-foot">
          <div className="slides">
            0{current + 1}
            <div>
              {rides.map((item, i) => (
                <button
                  key={item.art}
                  aria-label={'Xem ' + item.line}
                  aria-pressed={current === i}
                  onClick={() => setCurrent(i)}
                />
              ))}
            </div>
            <span>0{rides.length}</span>
          </div>
          <div className="slide-nav">
            <button aria-label="Ảnh trước" onClick={() => move(-1)}>
              <ArrowLeft />
            </button>
            <button aria-label="Ảnh tiếp theo" onClick={() => move(1)}>
              <ArrowRight />
            </button>
          </div>
        </div>
      </div>
    </section>
  )
}

function Highlights() {
  const rail = useRef<HTMLDivElement>(null)
  function slide(direction: number) {
    const row = rail.current!
    if (row.children.length < 2) return
    const step = row.children[1].getBoundingClientRect().x - row.children[0].getBoundingClientRect().x
    const max = row.scrollWidth - row.clientWidth
    const next =
      direction > 0 && row.scrollLeft >= max - 2
        ? 0
        : direction < 0 && row.scrollLeft < 2
          ? max
          : row.scrollLeft + direction * step
    row.scrollTo({
      left: next,
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    })
  }
  return (
    <section className="container collection">
      <div className="section-top">
        <h2>Xe đạp nổi bật</h2>
        <div className="slide-nav">
          <button aria-label="Xe trước" onClick={() => slide(-1)}>
            <ArrowLeft />
          </button>
          <button aria-label="Xe tiếp theo" onClick={() => slide(1)}>
            <ArrowRight />
          </button>
        </div>
      </div>
      <div className="highlight-rail" ref={rail}>
        {featuredBikes.map((bike) => (
          <ProductCard key={bike.id} bike={bike} />
        ))}
      </div>
    </section>
  )
}

export function Storefront() {
  const [params] = useSearchParams()
  if (params.has('danh_muc')) return <Navigate replace to={'/xe-dap?' + params} />
  return (
    <main className="home">
      <Cover />
      <section className="container collection">
        <div className="section-top">
          <h2>Khám phá dòng xe</h2>
          <Link to="/xe-dap">
            Tất cả xe đạp <ArrowUpRight size={19} />
          </Link>
        </div>
        <div className="collection-grid">
          {collections.map((cover, i) => (
            <Link key={cover} to={'/xe-dap?danh_muc=' + categories[i].slug}>
              <img src={'/images/' + cover} alt="" />
              <span>
                {categories[i].name} <ArrowUpRight />
              </span>
            </Link>
          ))}
        </div>
      </section>
      <Highlights />
      <Studio />
      <Story />
    </main>
  )
}
