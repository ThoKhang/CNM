import { useRef, useState, type CSSProperties, type Touch, type TouchEvent } from 'react'
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUpRight, Box } from 'lucide-react'
import { Link, Navigate, useSearchParams } from 'react-router'
import { scrollBehavior } from '../../components/storeMotion'
import { ProductCard } from './ShopPanels'
import { featuredBikes, categories } from './sample'
import { Studio } from '../studio/Showroom'
import { Guide, Story } from './About'
import './home.css'

const rides = [
  {
    title: ['Bứt phá', 'mọi giới hạn.'],
    art: 'aero-dusk.webp',
    bike: 'aero-r1',
    line: 'Xe đạp đường trường',
    text: 'Cùng Aero R1 Carbon chinh phục những con đèo và bứt tốc trên đường bằng.',
    alt: 'Xe đua Aero R1 Carbon màu đỏ trên đỉnh đèo lúc hoàng hôn',
  },
  {
    title: ['Làm chủ', 'đường mòn.'],
    art: 'rider.jpg',
    bike: 'ridge-x3',
    line: 'Xe đạp địa hình',
    text: 'Ridge X3 Trail với lốp gai rộng và giảm xóc trước sau cho những đoạn đường gồ ghề.',
    alt: 'Tay đua xe địa hình vượt đường núi trong nắng cuối ngày',
  },
  {
    title: ['Rời phố,', 'tìm tự do.'],
    art: 'expedition.webp',
    bike: 'terra-g2',
    line: 'Xe đạp Gravel',
    text: 'Từ đường nhựa đến lối mòn rải sỏi, đi xa hơn với khung titan của Terra G2 Gravel.',
    alt: 'Đạp xe trên đường sỏi qua thảo nguyên',
  },
]
const collections = [
  { category: categories[0], caption: 'Tốc độ trên những cung đường dài' },
  { category: categories[1], caption: 'Bám đường trên những lối mòn gồ ghề' },
  { category: categories[2], caption: 'Thoải mái trên từng con phố' },
  { category: categories[3], caption: 'Tự do từ đường nhựa đến đường sỏi' },
]

const wrap = (index: number, length: number) => ((index % length) + length) % length
const twoDigits = (n: number) => String(n).padStart(2, '0')

function useSwipe(move: (step: number) => void) {
  const start = useRef<Touch | null>(null)
  return {
    onTouchStart(event: TouchEvent) {
      start.current = event.touches.length === 1 ? event.touches[0] : null
    },
    onTouchEnd(event: TouchEvent) {
      const touch = start.current
      start.current = null
      if (!touch) return
      const { clientX, clientY } = event.changedTouches[0]
      const distance = clientX - touch.clientX
      if (Math.abs(distance) > Math.max(48, Math.abs(clientY - touch.clientY)))
        move(distance < 0 ? 1 : -1)
    },
  }
}

function Arrows({ label, move }: { label: string; move: (step: number) => void }) {
  return (
    <div className="slide-nav">
      <button aria-label={label + ' trước'} onClick={() => move(-1)}>
        <ArrowLeft />
      </button>
      <button aria-label={label + ' tiếp theo'} onClick={() => move(1)}>
        <ArrowRight />
      </button>
    </div>
  )
}

function Cover() {
  const [current, setCurrent] = useState(0)
  const ride = rides[current]
  const move = (step: number) => setCurrent((i) => wrap(i + step, rides.length))
  const swipe = useSwipe(move)
  return (
    <section
      className="cover"
      aria-label="Bộ sưu tập nổi bật"
      aria-roledescription="Trình chiếu"
      {...swipe}
    >
      <div className="cover-backdrop">
        {rides.map((item, i) => (
          <img
            key={item.bike}
            className={'cover-art' + (current === i ? ' is-current' : '')}
            src={'/images/' + item.art}
            alt={item.alt}
            aria-hidden={current !== i}
            fetchPriority={i === 0 ? 'high' : 'low'}
          />
        ))}
      </div>
      <div className="container cover-inner">
        <div aria-live="polite" aria-atomic="true">
          <div className="cover-text" key={ride.bike}>
            <p className="kicker">{ride.line}</p>
            <h1>
              {ride.title.map((line, i) => (
                <span key={line}>
                  <span>
                    {i ? ' ' : ''}
                    {line}
                  </span>
                </span>
              ))}
            </h1>
            <p className="cover-description">{ride.text}</p>
            <div className="cover-links">
              <Link className="cta" to={'/san-pham/' + ride.bike}>
                Khám phá xe <ArrowUpRight size={19} />
              </Link>
              <Link className="text-link" to={'/xe-3d/' + ride.bike}>
                <Box size={19} /> Xem xe 3D
              </Link>
            </div>
          </div>
        </div>
        <div className="cover-foot">
          <div className="slides">
            <span>{twoDigits(current + 1)}</span>
            <div className="slide-track">
              {rides.map((item, i) => (
                <button
                  key={item.bike}
                  aria-pressed={current === i}
                  aria-label={'Xem ' + item.line}
                  onClick={() => setCurrent(i)}
                />
              ))}
              <i style={{ transform: 'translateX(' + current * 100 + '%)' }} />
            </div>
            <span>{twoDigits(rides.length)}</span>
            <Arrows label="Ảnh" move={move} />
          </div>
          <button
            className="cover-down"
            onClick={() =>
              document.getElementById('dong-xe')?.scrollIntoView({
                behavior: scrollBehavior(),
              })
            }
          >
            Khám phá dòng xe <ArrowDown size={18} />
          </button>
        </div>
      </div>
    </section>
  )
}

function Collections() {
  // Keep adjacent frames mounted as they cross either end of the collection.
  const [position, setPosition] = useState(0)
  const move = (step: number) => setPosition((index) => index + step)
  const swipe = useSwipe(move)
  const current = wrap(position, collections.length)
  const { category, caption } = collections[current]
  const path = '/xe-dap?danh_muc=' + category.slug
  return (
    <section id="dong-xe" className="disciplines" aria-label="Dòng xe" aria-roledescription="Trình chiếu">
      <div className="collection-intro" data-reveal>
        <h2>Khám phá dòng xe</h2>
        <div className="collection-picker" role="group" aria-label="Chọn dòng xe">
          {collections.map(({ category }, index) => (
            <button
              key={category.slug}
              aria-pressed={current === index}
              onClick={() => {
                const forward = wrap(index - current, collections.length)
                move(forward > collections.length / 2 ? forward - collections.length : forward)
              }}
            >
              {category.name}
            </button>
          ))}
        </div>
      </div>
      <div className="collection-stage" {...swipe} data-reveal>
        {[-2, -1, 0, 1, 2].map((offset) => {
          const index = position + offset
          const item = collections[wrap(index, collections.length)]
          return (
            <div
              key={index}
              className={'collection-frame ' + item.category.slug}
              style={{ '--step': offset } as CSSProperties}
            >
              <img src={'/images/' + item.category.cover} alt="" loading="lazy" draggable={false} />
              {offset === 0 ? (
                <Link to={path} aria-label={'Xem xe ' + category.name}>
                  <span>
                    <ArrowUpRight />
                  </span>
                </Link>
              ) : Math.abs(offset) === 1 ? (
                <button
                  tabIndex={-1}
                  aria-label={'Chọn ' + item.category.name}
                  onClick={() => move(offset)}
                />
              ) : null}
            </div>
          )
        })}
      </div>
      <div className="collection-caption">
        <div aria-live="polite">
          <Link className="collection-name" key={category.slug} to={path}>
            <h3>{category.name}</h3>
            <span>{caption}</span>
          </Link>
        </div>
        <div className="slides">
          <span>
            {twoDigits(current + 1)} <i>/ {twoDigits(collections.length)}</i>
          </span>
          <Arrows label="Dòng xe" move={move} />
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
    row.scrollTo({ left: next, behavior: scrollBehavior() })
  }
  return (
    <section className="collection highlights">
      <div className="section-top" data-reveal>
        <h2>Xe đạp nổi bật</h2>
        <Arrows label="Xe" move={slide} />
      </div>
      <div className="highlight-rail" ref={rail}>
        {featuredBikes.map((bike) => (
          <ProductCard key={bike.id} bike={bike} />
        ))}
      </div>
      <div className="all-bikes">
        <Link className="text-link" to="/xe-dap">
          Tất cả xe đạp <ArrowUpRight size={17} />
        </Link>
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
      <Collections />
      <Highlights />
      <Studio />
      <Guide />
      <Story />
    </main>
  )
}
