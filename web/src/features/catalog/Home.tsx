import { useQuery } from '@tanstack/react-query'
import { useRef, useState, type CSSProperties, type Touch, type TouchEvent } from 'react'
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUpRight, Box } from 'lucide-react'
import { Link, Navigate, useSearchParams } from 'react-router'
import { scrollBehavior } from '../../components/storeMotion'
import { http } from '../../lib/http'
import { CatalogCard } from './CatalogCard'
import { homeBrandSections } from './brands'
import type { BrandOption } from './catalogApi'
import type { ProductData } from './productSelection'
import { previewBike } from './sample'
import { Studio } from '../studio/Showroom'
import { Guide, Story } from './About'
import './home.css'

type Banner = { tieu_de: [string, string]; anh: string; danh_muc: string; mo_hinh: string; nhan: string; mo_ta_anh: string }
type HomeCategory = { ma_danh_muc: string; ten_danh_muc: string; duong_dan_tinh: string }
type HomeData = {
  banner: Banner[]
  danh_muc: HomeCategory[]
  thuong_hieu: BrandOption[]
  moi: ProductData[]
  noi_bat: ProductData[]
  ban_chay: ProductData[]
  theo_danh_muc: { danh_muc: HomeCategory; san_pham: ProductData[] }[]
}
type CollectionSlide = { category: { slug: string; name: string; cover: string }; caption: string }

const bannerDescriptions: Record<string, string> = {
  'aero-r1': 'Cùng Aero R1 Carbon chinh phục những con đèo và bứt tốc trên đường bằng.',
  'ridge-x3': 'Ridge X3 Trail với lốp gai rộng và giảm xóc trước sau cho những đoạn đường gồ ghề.',
  'terra-g2': 'Từ đường nhựa đến lối mòn rải sỏi, đi xa hơn với khung titan của Terra G2 Gravel.',
}
const collectionDetails: Record<string, { cover: string; caption: string }> = {
  'duong-truong': { cover: 'race.jpg', caption: 'Tốc độ trên những cung đường dài' },
  'dia-hinh': { cover: 'trail.jpg', caption: 'Bám đường trên những lối mòn gồ ghề' },
  'do-thi': { cover: 'urban.jpg', caption: 'Thoải mái trên từng con phố' },
  gravel: { cover: 'expedition.webp', caption: 'Tự do từ đường nhựa đến đường sỏi' },
}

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

function Cover({ rides }: { rides: Banner[] }) {
  const [current, setCurrent] = useState(0)
  const active = wrap(current, rides.length)
  const ride = rides[active]
  const preview = previewBike(ride.mo_hinh)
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
            key={item.anh}
            className={'cover-art' + (active === i ? ' is-current' : '')}
            src={item.anh}
            onError={(event) => { event.currentTarget.hidden = true }}
            alt={item.mo_ta_anh}
            aria-hidden={active !== i}
            fetchPriority={i === 0 ? 'high' : 'low'}
          />
        ))}
      </div>
      <div className="container cover-inner">
        <div aria-live="polite" aria-atomic="true">
          <div className="cover-text" key={ride.mo_hinh}>
            <p className="kicker">{ride.nhan}</p>
            <h1>
              {ride.tieu_de.map((line, i) => (
                <span key={line}>
                  <span>
                    {i ? ' ' : ''}
                    {line}
                  </span>
                </span>
              ))}
            </h1>
            <p className="cover-description">{bannerDescriptions[ride.mo_hinh] ?? ride.mo_ta_anh}</p>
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
          <div className="slides">
            <span>{twoDigits(active + 1)}</span>
            <div className="slide-track">
              {rides.map((item, i) => (
                <button
                  key={item.mo_hinh}
                  aria-pressed={active === i}
                  aria-label={'Xem ' + item.nhan}
                  onClick={() => setCurrent(i)}
                />
              ))}
              <i style={{ width: 100 / rides.length + '%', transform: 'translateX(' + active * 100 + '%)' }} />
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

function Collections({ collections }: { collections: CollectionSlide[] }) {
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

type BikeGroup = { label: string; title: string; products: ProductData[]; href: string }

function ProductRail({ groups }: { groups: BikeGroup[] }) {
  const rail = useRef<HTMLDivElement>(null)
  const [choice, setChoice] = useState('')
  const group = groups.find((item) => item.label === choice) ?? groups[0]
  const { title, products, href } = group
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
    <section className="collection highlights" aria-label="Danh sách xe đạp">
      <div className="section-top" data-reveal>
        <h2 aria-live="polite">{title}</h2>
        {products.length > 1 && <Arrows label="Xe" move={slide} />}
      </div>
      {groups.length > 1 && (
        <div className="bike-groups" role="group" aria-label="Chọn nhóm sản phẩm">
          {groups.map(({ label }) => (
            <button key={label} aria-pressed={label === group.label} onClick={() => setChoice(label)}>
              {label}
            </button>
          ))}
        </div>
      )}
      <div className="highlight-rail" key={group.label} ref={rail}>
        {products.map((product) => (
          <CatalogCard key={product.ma_san_pham} product={product} />
        ))}
      </div>
      <div className="all-bikes">
        <Link className="text-link" to={href}>
          {href.includes('danh_muc=') ? 'Xem thêm xe ' + group.label : 'Xem tất cả xe đạp'} <ArrowUpRight size={17} />
        </Link>
      </div>
    </section>
  )
}
export function Storefront() {
  const [params] = useSearchParams()
  const query = useQuery({
    queryKey: ['store-home'],
    queryFn: async ({ signal }) => (await http.get<{ data: HomeData }>('/api/v1/home', { signal })).data.data,
    enabled: !params.has('danh_muc'),
    retry: false,
  })
  if (params.has('danh_muc')) return <Navigate replace to={'/xe-dap?' + params} />
  return (
    <main className="home">
      {query.isPending && <p className="container" role="status">Đang tải trang chủ…</p>}
      {query.isError && <div className="container actions" role="alert">
        Không tải được dữ liệu trang chủ. <button className="secondary" onClick={() => query.refetch()}>Thử lại</button>
      </div>}
      {query.data && <HomeCatalog home={query.data} />}
      <Studio />
      <Guide />
      <Story />
    </main>
  )
}

function HomeCatalog({ home }: { home: HomeData }) {
  const { catalog, demo } = homeBrandSections(home.thuong_hieu)
  const brandSections = [
    ...(catalog.length ? [{ key: 'catalog', title: 'Thương hiệu', ariaLabel: 'Thương hiệu xe đạp', items: catalog }] : []),
    ...(demo.length ? [{ key: 'demo', title: 'Xe minh họa 3D', ariaLabel: 'Nhóm xe minh họa 3D', items: demo }] : []),
  ]
  const bySlug = new Map(home.danh_muc.map((category) => [category.duong_dan_tinh, category]))
  const collections = Object.entries(collectionDetails).flatMap(([slug, { cover, caption }]) => {
    const category = bySlug.get(slug)
    if (!category) return []
    return [{ category: { slug, name: category.ten_danh_muc, cover }, caption }]
  })
  const groups = [
    { label: 'Nổi bật', title: 'Xe đạp nổi bật', products: home.noi_bat, href: '/xe-dap' },
    { label: 'Mới nhất', title: 'Xe đạp mới nhất', products: home.moi, href: '/xe-dap?sort=moi_nhat' },
    { label: 'Bán chạy', title: 'Xe đạp bán chạy', products: home.ban_chay, href: '/xe-dap' },
    ...collections.map(({ category: { name, slug } }) => ({
      label: name,
      title: 'Xe đạp ' + name.toLocaleLowerCase('vi'),
      products: home.theo_danh_muc.find(({ danh_muc }) => danh_muc.duong_dan_tinh === slug)?.san_pham ?? [],
      href: '/xe-dap?danh_muc=' + slug,
    })),
  ].filter(({ products }) => products.length > 0)

  return (
    <>
      {home.banner.length > 0 && <Cover rides={home.banner} />}
      {collections.length > 0 && <Collections collections={collections} />}
      {groups.length > 0 && <ProductRail groups={groups} />}
      {brandSections.length > 0 && (
        <section className="bike-brands-section" aria-label="Thương hiệu và xe minh họa">
          {brandSections.map(({ key, title, ariaLabel, items }) => (
            <nav key={key} className={'bike-brands' + (key === 'demo' ? ' is-demo' : '')} aria-label={ariaLabel}>
              <strong>{title}</strong>
              <div>
                {items.map(({ duong_dan_tinh: slug, ten_thuong_hieu: name, logo_url: logo }) => (
                  <Link key={slug} to={'/xe-dap?' + new URLSearchParams({ thuong_hieu: slug })}>
                    {logo && (
                      <img
                        key={logo}
                        src={logo.startsWith('/api/') ? (http.defaults.baseURL ?? '') + logo : logo}
                        alt=""
                        width={28}
                        height={28}
                        loading="lazy"
                        onError={(event) => { event.currentTarget.hidden = true }}
                      />
                    )}
                    <span>{name}</span>
                    <ArrowUpRight size={16} aria-hidden="true" />
                  </Link>
                ))}
              </div>
            </nav>
          ))}
        </section>
      )}
    </>
  )
}
