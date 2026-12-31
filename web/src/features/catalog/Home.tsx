import { useQuery } from '@tanstack/react-query'
import { useLayoutEffect, useRef, useState } from 'react'
import { ArrowUpRight, ChevronDown, SlidersHorizontal } from 'lucide-react'
import { Link, Navigate, useSearchParams } from 'react-router'
import { observeReveals, scrollBehavior } from '../../components/storeMotion'
import { http } from '../../lib/http'
import { CatalogCard } from './CatalogCard'
import { homeBrandSections } from './brands'
import type { BrandOption } from './catalogApi'
import type { ProductData } from './productSelection'
import { homeSku } from './bikeSpecs'
import { Arrows, Cover, type Banner } from './HomeCover'
import { Collections, collectionDetails } from './RideExplorer'
import { BikeComparison, comparisonLimit } from './BikeComparison'
import { Studio } from '../studio/Showroom'
import { Guide, Story } from './About'
import './home.css'
import './home-navigation.css'
import './home-showcase.css'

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

type BikeGroup = { label: string; title: string; products: ProductData[]; href: string }

function ProductRail({ groups }: { groups: BikeGroup[] }) {
  const rail = useRef<HTMLDivElement>(null)
  const [choice, setChoice] = useState<{ label: string; direction: 'next' | 'previous' } | null>(null)
  const [variants, setVariants] = useState<Record<string, string>>({})
  const [ids, setIds] = useState<string[]>([])
  // Hai thẻ ở hai nhóm khác nhau vẫn dùng chung lựa chọn màu và SKU.
  const allProducts = groups.flatMap(group => group.products)
  const selected = ids.flatMap(id => {
    const product = allProducts.find(p => p.ma_san_pham === id)
    if (!product) return []
    const sku = homeSku(product, variants[id])
    return sku ? [{ product, sku }] : []
  })
  function remove(id: string) {
    setIds(prev => prev.filter(value => value !== id))
  }
  const groupIndex = Math.max(0, groups.findIndex(item => item.label === choice?.label))
  const group = groups[groupIndex]
  const { title, products, href } = group
  function chooseGroup(index: number) {
    if (index === groupIndex || !groups[index]) return
    setChoice({ label: groups[index].label, direction: index > groupIndex ? 'next' : 'previous' })
  }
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
    <section className="collection highlights" aria-label="Danh sách xe đạp" data-switch={choice?.direction}>
      <div className="section-top" data-reveal>
        <h2 aria-live="polite" aria-atomic="true"><span key={group.label}>{title}</span></h2>
        <Link className="text-link" to={href}>
          {href.includes('danh_muc=') ? 'Xem thêm xe ' + group.label : 'Tất cả xe đạp'} <ArrowUpRight size={17} />
        </Link>
      </div>
      <div className="highlight-controls">
        {groups.length > 1 && (
          <>
            <div className="bike-groups" role="group" aria-label="Chọn nhóm sản phẩm">
              {groups.map(({ label }, index) => (
                <button key={label} aria-pressed={label === group.label} onClick={() => chooseGroup(index)}>
                  {label}
                </button>
              ))}
            </div>
            <label className="bike-group-select">
              <SlidersHorizontal aria-hidden="true" size={16} />
              <select aria-label="Chọn nhóm sản phẩm" value={group.label} onChange={e => chooseGroup(e.currentTarget.selectedIndex)}>
                {groups.map(({ label }) => <option key={label}>{label}</option>)}
              </select>
              <ChevronDown aria-hidden="true" size={16} />
            </label>
          </>
        )}
        {products.length > 1 && <Arrows label="Xe" move={slide} />}
      </div>
      <div className="highlight-rail" key={group.label} ref={rail}>
        {products.map(product => {
          const id = product.ma_san_pham
          const checked = ids.includes(id)
          return <CatalogCard key={id} product={product} home={{
            selected: checked,
            full: selected.length >= comparisonLimit,
            skuId: variants[id],
            onColor: skuId => setVariants(prev => ({ ...prev, [id]: skuId })),
            toggle: () => checked ? remove(id) : setIds([...selected.map(s => s.product.ma_san_pham), id]),
          }} />
        })}
      </div>
      {selected.length > 0 && <BikeComparison bikes={selected} remove={remove} clear={() => setIds([])} />}
    </section>
  )
}
export function Storefront() {
  const [params] = useSearchParams()
  const main = useRef<HTMLElement>(null)
  const query = useQuery({
    queryKey: ['store-home'],
    queryFn: async ({ signal }) => (await http.get<{ data: HomeData }>('/api/v1/home', { signal })).data.data,
    enabled: !params.has('danh_muc'),
    retry: false,
  })
  useLayoutEffect(() => {
    if (query.data && main.current) return observeReveals(main.current)
  }, [query.data])
  if (params.has('danh_muc')) return <Navigate replace to={'/xe-dap?' + params} />
  return (
    <main className="home" ref={main}>
      {query.isPending && <p className="cover home-loading" role="status">Đang tải trang chủ…</p>}
      {query.isError && <div className="container actions home-load-error" role="alert">
        Không tải được dữ liệu trang chủ. <button className="secondary" onClick={() => query.refetch()}>Thử lại</button>
      </div>}
      {query.data && <HomeCatalog home={query.data} />}
      {query.isError && !query.data && <><Collections collections={[]} /><Studio /></>}
      <Guide />
      <Story />
    </main>
  )
}

function HomeCatalog({ home }: { home: HomeData }) {
  const { catalog, demo } = homeBrandSections(home.thuong_hieu)
  const bySlug = new Map(home.danh_muc.map((category) => [category.duong_dan_tinh, category]))
  const collections = Object.entries(collectionDetails).flatMap(([slug, details]) => {
    const category = bySlug.get(slug)
    if (!category) return []
    return [{ slug, name: category.ten_danh_muc, ...details }]
  })
  const groups = [
    { label: 'Nổi bật', title: 'Xe đạp nổi bật', products: home.noi_bat, href: '/xe-dap' },
    { label: 'Mới nhất', title: 'Xe đạp mới nhất', products: home.moi, href: '/xe-dap?sort=moi_nhat' },
    { label: 'Bán chạy', title: 'Xe đạp bán chạy', products: home.ban_chay, href: '/xe-dap' },
    ...collections.map(({ name, slug }) => ({
      label: name,
      title: 'Xe đạp ' + name.toLocaleLowerCase('vi'),
      products: home.theo_danh_muc.find(({ danh_muc }) => danh_muc.duong_dan_tinh === slug)?.san_pham ?? [],
      href: '/xe-dap?danh_muc=' + slug,
    })),
  ].filter(({ products }) => products.length > 0)

  return (
    <>
      {home.banner.length > 0 && <Cover rides={home.banner} products={groups.flatMap(group => group.products)} />}
      <Collections collections={collections} />
      {groups.length > 0 && <ProductRail groups={groups} />}
      {catalog.length > 0 && <nav className="bike-brands" aria-label="Thương hiệu xe đạp" data-reveal>
        <h2>Khám phá theo thương hiệu</h2>
        <div>{catalog.map(brand => <BrandLink key={brand.ma_thuong_hieu} brand={brand} />)}</div>
      </nav>}
      <Studio>
        {!!demo.length && <details className="demo-dealers">
          <summary>Xe minh họa 3D</summary>
          <nav aria-label="Nhóm xe minh họa 3D">
            {demo.map(item => <Link key={item.ma_thuong_hieu} to={'/xe-dap?thuong_hieu=' + item.duong_dan_tinh}>
              {item.ten_thuong_hieu} <ArrowUpRight size={14} />
            </Link>)}
          </nav>
        </details>}
      </Studio>
    </>
  )
}

const logos = new Set(['cannondale', 'giant', 'specialized', 'trek'])

function BrandLink({ brand }: { brand: BrandOption }) {
  const { ten_thuong_hieu: name, duong_dan_tinh: slug, logo_url: logo } = brand
  const [failed, setFailed] = useState<string[]>([])
  const src = logo?.startsWith('/api/') ? (http.defaults.baseURL ?? '') + logo : logo
  const local = logos.has(slug) && name.toLowerCase() === slug ? '/brands/' + slug + '.svg' : ''
  const image = src && !failed.includes(src) ? src : local
  return (
    <Link to={'/xe-dap?thuong_hieu=' + slug} aria-label={name}>
      {image && !failed.includes(image)
        ? <img className={image === local ? slug : undefined} src={image} alt={name} loading="lazy" onError={() => setFailed(prev => [...prev, image])} />
        : <span>{name}</span>}
      <ArrowUpRight size={16} aria-hidden="true" />
    </Link>
  )
}
