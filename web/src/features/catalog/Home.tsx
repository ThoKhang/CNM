import { useQuery } from '@tanstack/react-query'
import { useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, ArrowUpRight, Box } from 'lucide-react'
import { Link, Navigate, useSearchParams } from 'react-router'
import { CatalogCard } from './CatalogCard'
import { http } from '../../lib/http'
import type { BrandOption, CategoryOption } from './catalogApi'
import type { ProductData } from './productSelection'
import { Studio } from '../studio/Showroom'
import { Story } from './About'
import './home.css'

type Banner = { tieu_de: [string, string]; anh: string; danh_muc: string; mo_hinh: string; nhan: string; mo_ta_anh: string }
type HomeData = {
  banner: Banner[]
  danh_muc: CategoryOption[]
  thuong_hieu: (BrandOption & { logo_url: string | null })[]
  moi: ProductData[]
  noi_bat: ProductData[]
  ban_chay: ProductData[]
  theo_danh_muc: { danh_muc: CategoryOption; san_pham: ProductData[] }[]
}

const collections: Record<string, string> = {
  'duong-truong': 'race.jpg', 'dia-hinh': 'trail.jpg', 'do-thi': 'urban.jpg', gravel: 'expedition.webp',
}

function Cover({ rides }: { rides: Banner[] }) {
  const [current, setCurrent] = useState(0)
  const start = useRef<{ x: number; y: number } | null>(null)
  const active = current % rides.length
  const ride = rides[active]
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
          key={item.anh}
          className={'cover-art' + (active === i ? ' is-current' : '')}
          src={item.anh}
          alt={item.mo_ta_anh}
          aria-hidden={current !== i}
          fetchPriority={i === 0 ? 'high' : 'low'}
        />
      ))}
      <div className="container cover-inner">
        <div key={ride.mo_hinh} className="cover-text" aria-live="polite">
          <p className="kicker">{ride.nhan}</p>
          <h1>
            {ride.tieu_de[0]}
            <br />
            {ride.tieu_de[1]}
          </h1>
          <div className="cover-links">
            <Link className="cta" to={'/xe-dap?danh_muc=' + ride.danh_muc}>
              Khám phá xe <ArrowUpRight size={20} />
            </Link>
            <Link className="cta glass" to={'/xe-3d/' + ride.mo_hinh}>
              <Box size={20} /> Xem xe 3D
            </Link>
          </div>
        </div>
        <div className="cover-foot">
          <div className="slides">
            0{active + 1}
            <div>
              {rides.map((item, i) => (
                <button
                  key={item.anh}
                  aria-label={'Xem ' + item.nhan}
                  aria-pressed={active === i}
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

function ProductRail({ title, products, href }: { title: string; products: ProductData[]; href?: string }) {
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
  if (!products.length) return null
  return (
    <section className="container collection">
      <div className="section-top">
        <h2>{title}</h2>
        {href && <Link to={href}>Xem tất cả <ArrowUpRight size={19} /></Link>}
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
        {products.map((product) => (
          <CatalogCard key={product.ma_san_pham} product={product} />
        ))}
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
      <Story />
    </main>
  )
}

function HomeCatalog({ home }: { home: HomeData }) {
  return (
    <>
      {home.banner.length > 0 && <Cover rides={home.banner} />}
      {home.danh_muc.length > 0 && <section className="container collection">
        <div className="section-top">
          <h2>Khám phá dòng xe</h2>
          <Link to="/xe-dap">
            Tất cả xe đạp <ArrowUpRight size={19} />
          </Link>
        </div>
        <div className="collection-grid">
          {home.danh_muc.map((category) => (
            <Link key={category.ma_danh_muc} to={'/xe-dap?danh_muc=' + category.duong_dan_tinh}>
              <img src={'/images/' + (collections[category.duong_dan_tinh] ?? 'urban.jpg')} alt="" />
              <span>
                {category.ten_danh_muc} <ArrowUpRight />
              </span>
            </Link>
          ))}
        </div>
      </section>}
      {home.thuong_hieu.length > 0 && (
        <section className="container collection">
          <div className="section-top"><h2>Thương hiệu</h2></div>
          <div className="actions">
            {home.thuong_hieu.map((brand) => (
              <Link className="secondary" key={brand.ma_thuong_hieu} to={'/xe-dap?thuong_hieu=' + brand.duong_dan_tinh}>
                {brand.logo_url && <img src={brand.logo_url.startsWith('/api/') ? (http.defaults.baseURL ?? '') + brand.logo_url : brand.logo_url} alt="" width={28} height={28} />}
                {brand.ten_thuong_hieu}
              </Link>
            ))}
          </div>
        </section>
      )}
      <ProductRail title="Sản phẩm mới" products={home.moi} href="/xe-dap?sort=moi_nhat" />
      <ProductRail title="Xe đạp nổi bật" products={home.noi_bat} />
      <ProductRail title="Sản phẩm bán chạy" products={home.ban_chay} />
      {home.theo_danh_muc.map(({ danh_muc, san_pham }) => (
        <ProductRail key={danh_muc.ma_danh_muc} title={danh_muc.ten_danh_muc} products={san_pham}
          href={'/xe-dap?danh_muc=' + danh_muc.duong_dan_tinh} />
      ))}
    </>
  )
}
