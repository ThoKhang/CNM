import { useQuery } from '@tanstack/react-query'
import { useLayoutEffect, useRef, useState } from 'react'
import { SlidersHorizontal, X } from 'lucide-react'
import { Navigate, useLocation, useSearchParams } from 'react-router'
import { Modal } from '../../components/Modal'
import { Crumb, Empty, SearchBox } from '../../components/UI'
import { http } from '../../lib/http'
import { scrollBehavior } from '../../components/storeMotion'
import { CatalogCard } from './CatalogCard'
import { CatalogPagination, FilterChoice, FilterGroup } from './CatalogControls'
import { ColorDot } from './ColorDot'
import { brandLabel, catalogBrandGroups, fallbackDemoBrands } from './brands'
import { brandParams, catalogRequest, compareSizes, wheelLabel, type BrandOption, type CategoryOption } from './catalogApi'
import { categories as categoryArt, formatPrice } from './sample'
import { useProductListing, useSettledSearch } from './useCatalog'
import './catalog.css'

export { Storefront } from './Home'

function shouldReplaceHistory(lastTyping: { current: number }, key: string) {
  if (key !== 'q') {
    lastTyping.current = 0
    return false
  }
  const now = Date.now()
  const replace = now - lastTyping.current < 250
  lastTyping.current = now
  return replace
}

function filterText(key: string, value: string, categories: CategoryOption[], brands: BrandOption[]) {
  switch (key) {
    case 'danh_muc':
      return categories.find((c) => c.duong_dan_tinh === value)?.ten_danh_muc ?? value
    case 'thuong_hieu':
      return brandLabel(value, brands)
    case 'gia_tu':
      return 'Từ ' + formatPrice(Number(value))
    case 'gia':
    case 'gia_den':
      return 'Đến ' + formatPrice(Number(value))
    case 'khung':
      return 'Khung ' + value
    case 'banh':
      return 'Bánh ' + wheelLabel(value)
    case 'con_hang':
      return 'Còn hàng'
    default:
      return value
  }
}

export function Catalog({ accessories = false }: { accessories?: boolean }) {
  const [params, setParams] = useSearchParams()
  const location = useLocation()
  const latestParams = useRef(params)
  useLayoutEffect(() => {
    latestParams.current = params
  }, [location.key, params])

  function updateParams(next: URLSearchParams, replace = false) {
    // Apply rapid edits to the latest selection while the router renders the new URL.
    latestParams.current = next
    setParams(next, { replace })
  }

  const [show, setShow] = useState(false)
  const results = useRef<HTMLElement>(null)
  function viewResults() {
    results.current?.focus({ preventScroll: true })
    results.current?.scrollIntoView({ block: 'start', behavior: scrollBehavior() })
  }
  const term = params.get('q') || ''
  const lastTyping = useRef(0)
  const settled = useSettledSearch(term)
  const categoryQuery = useQuery({
    queryKey: ['catalog-categories'],
    queryFn: async ({ signal }) => (await http.get<{ data: CategoryOption[] }>('/api/v1/categories', { signal })).data.data,
    retry: false,
  })
  const brandQuery = useQuery({
    queryKey: ['catalog-brands'],
    queryFn: async ({ signal }) => (await http.get<{ data: BrandOption[] }>('/api/v1/brands', { signal })).data.data,
    retry: false,
  })
  const root = accessories ? 'phu-kien' : 'xe-dap'
  const categories = categoryQuery.data ?? []
  const parent = categories.find((item) => item.duong_dan_tinh === root)
  const children = categories.filter((item) => item.ma_danh_muc_cha === parent?.ma_danh_muc)
  const request = catalogRequest(params, accessories, children.map((item) => item.duong_dan_tinh))
  const products = useProductListing(request, settled && (!params.has('danh_muc') || !categoryQuery.isPending))
  const meta = products.data?.meta
  const brandIds = meta?.bo_loc.ma_thuong_hieu
  const normalizedBrandParams = brandParams(params)
  const selectedBrandSlugs = normalizedBrandParams.getAll('thuong_hieu')
  const selectedBrandSet = new Set(selectedBrandSlugs)
  const allKnownBrands =
    brandQuery.data && brandQuery.data.length > 0
      ? brandQuery.data
      : brandQuery.isSuccess
        ? fallbackDemoBrands()
        : []
  const { catalog: catalogBrands, demo: demoBrands } = catalogBrandGroups(
    allKnownBrands,
    brandIds,
    selectedBrandSlugs,
  )
  const loading = !settled || products.isPending || products.isPlaceholderData
  const rows = products.data?.data ?? []
  const slug = params.getAll('danh_muc').length === 1 ? params.get('danh_muc') : root
  const selected = categories.find((item) => item.duong_dan_tinh === slug)
  const selectedArt = categoryArt.find((item) => item.slug === (accessories ? root : slug))?.cover

  // Keep links from the previous combined catalogue pointed at the correct section.
  if (selected && selected.ma_danh_muc_cha !== parent?.ma_danh_muc && slug !== root) {
    const other = accessories ? 'xe-dap' : 'phu-kien'
    const otherRoot = categories.find((item) => item.duong_dan_tinh === other)
    if (slug === other || selected.ma_danh_muc_cha === otherRoot?.ma_danh_muc) {
      return <Navigate replace to={'/' + other + '?' + params} />
    }
  }

  function change(key: string, value: string, multiple = false) {
    const next = new URLSearchParams(latestParams.current)
    if (key !== 'page') next.delete('page')
    if (key === 'sort') next.delete('sap_xep')
    if (key === 'gia_den') next.delete('gia')
    if (key === 'thuong_hieu') {
      const normalized = brandParams(next)
      for (const paramKey of ['thuong_hieu', 'thuong_hieu[]', 'hang']) next.delete(paramKey)
      for (const slugItem of normalized.getAll('thuong_hieu')) next.append('thuong_hieu', slugItem)
      value = value.trim().toLowerCase()
    }
    if (multiple) {
      if (next.has(key, value)) next.delete(key, value)
      else next.append(key, value)
    } else if (value) next.set(key, value)
    else next.delete(key)
    const replace = shouldReplaceHistory(lastTyping, key)
    updateParams(next, replace)
  }
  function removeFilter(key: string, value: string) {
    const next = new URLSearchParams(latestParams.current)
    if (key === 'thuong_hieu' || key === 'thuong_hieu[]' || key === 'hang') {
      const target = value.trim().toLowerCase()
      const remaining = brandParams(next).getAll('thuong_hieu').filter((item) => item !== target)
      for (const paramKey of ['thuong_hieu', 'thuong_hieu[]', 'hang']) next.delete(paramKey)
      for (const item of remaining) next.append('thuong_hieu', item)
    } else {
      next.delete(key, value)
    }
    next.delete('page')
    lastTyping.current = 0
    updateParams(next)
  }
  function clearFilters() {
    lastTyping.current = 0
    updateParams(new URLSearchParams())
  }
  const activeFilters: [string, string][] = [
    ...Array.from(params).filter(
      ([key, value]) =>
        ['danh_muc', 'mau', 'khung', 'banh', 'gia', 'gia_tu', 'gia_den', 'con_hang'].includes(key) &&
        !(key === 'danh_muc' && value === root),
    ),
    ...selectedBrandSlugs.map((brandSlug): [string, string] => ['thuong_hieu', brandSlug]),
  ]
  const variantFilter = (title: string, key: 'mau' | 'khung' | 'banh', options: string[]) => {
    const values = [...new Set([...options, ...params.getAll(key)])]
    if (!values.length) return null
    if (key === 'khung') values.sort(compareSizes)
    return (
      <FilterGroup title={title} count={params.getAll(key).length}>
        {values.map(value => (
          <FilterChoice key={value} selected={params.has(key, value)} toggle={() => change(key, value, true)}>
            {key === 'mau' && <ColorDot name={value} />}
            {key === 'banh' ? wheelLabel(value) : value}
          </FilterChoice>
        ))}
      </FilterGroup>
    )
  }
  const brandFilter = (title: string, brands: BrandOption[]) => brands.length > 0 && (
    <FilterGroup title={title} count={brands.filter(b => selectedBrandSet.has(b.duong_dan_tinh)).length}>
      {brands.map(brand => (
        <FilterChoice key={brand.ma_thuong_hieu} selected={selectedBrandSet.has(brand.duong_dan_tinh)}
          toggle={() => change('thuong_hieu', brand.duong_dan_tinh, true)}>
          {brand.ten_thuong_hieu}
        </FilterChoice>
      ))}
    </FilterGroup>
  )
  const priceFrom = params.get('gia_tu') || ''
  const priceTo = params.get('gia_den') || params.get('gia') || ''
  const groups = (
    <>
      <div className="row catalog-filter-heading">
        <h3><SlidersHorizontal size={18} /> Bộ lọc</h3>
        <button className="link" onClick={clearFilters}>Xóa lọc</button>
      </div>
      {(categoryQuery.isError || brandQuery.isError) && (
        <div role="alert">
          Không tải được danh mục hoặc thương hiệu.{' '}
          <button className="link" onClick={() => {
            if (categoryQuery.isError) void categoryQuery.refetch()
            if (brandQuery.isError) void brandQuery.refetch()
          }}>Thử lại</button>
        </div>
      )}
      {children.length > 0 && (
        <FilterGroup title={accessories ? 'Loại phụ kiện' : 'Dòng xe'}
          count={children.filter(c => params.has('danh_muc', c.duong_dan_tinh)).length}>
          {children.map(c => (
            <FilterChoice key={c.ma_danh_muc} selected={params.has('danh_muc', c.duong_dan_tinh)}
              toggle={() => change('danh_muc', c.duong_dan_tinh, true)}>
              {c.ten_danh_muc}
            </FilterChoice>
          ))}
        </FilterGroup>
      )}
      {brandFilter('Thương hiệu', catalogBrands)}
      {brandFilter('Xe minh họa 3D', demoBrands)}
      <FilterGroup title="Khoảng giá (₫)" count={Number(!!priceFrom) + Number(!!priceTo)}>
        <div className="price-filter">
          <label>Từ<input type="number" inputMode="numeric" min={0} placeholder="0" value={priceFrom}
            onChange={e => change('gia_tu', e.target.value)} /></label>
          <label>Đến<input type="number" inputMode="numeric" min={0} placeholder="Tối đa" value={priceTo}
            onChange={e => change('gia_den', e.target.value)} /></label>
        </div>
      </FilterGroup>
      {variantFilter('Màu sắc', 'mau', meta?.bo_loc.mau ?? [])}
      {!accessories && variantFilter('Khung xe', 'khung', meta?.bo_loc.khung ?? [])}
      {!accessories && variantFilter('Bánh xe', 'banh', meta?.bo_loc.banh ?? [])}
      <button type="button" className="stock-toggle" role="switch" aria-checked={params.has('con_hang')}
        onClick={() => change('con_hang', latestParams.current.has('con_hang') ? '' : '1')}>
        Chỉ hiện sản phẩm còn hàng <span aria-hidden="true" />
      </button>
      <button className="primary catalog-view-results" type="button" onClick={() => {
        setShow(false)
        requestAnimationFrame(viewResults)
      }}>
        {loading || products.isError ? 'Xem kết quả' : 'Xem ' + meta?.total + ' sản phẩm'}
      </button>
    </>
  )
  return (
    <main className="container page catalog-page">
      <div className="catalog-banner" key={selected?.duong_dan_tinh ?? 'all'}>
        <img alt="" className={selected?.duong_dan_tinh} src={'/images/' + (selectedArt ?? 'rider.jpg')} />
        <Crumb>{accessories ? 'Phụ kiện' : 'Xe đạp'}</Crumb>
        <h1 className="display">{selected?.ten_danh_muc ?? (accessories ? 'Phụ kiện' : 'Xe đạp')}</h1>
      </div>
      <div className="find-row">
        <SearchBox
          placeholder={accessories ? 'Tên hoặc mã phụ kiện' : 'Tên hoặc mã xe'}
          value={term}
          onChange={(v) => change('q', v)}
        />
        <strong aria-live="polite">{!loading && !products.isError && (meta?.total ?? 0) + ' sản phẩm'}</strong>
        <button className="secondary mobile" onClick={() => setShow(true)}>
          <SlidersHorizontal size={18} />
          Lọc{activeFilters.length > 0 ? ' (' + activeFilters.length + ')' : ''}
        </button>
        <select
          aria-label="Sắp xếp"
          value={new URLSearchParams(request).get('sort') || ''}
          onChange={(e) => change('sort', e.target.value)}
        >
          <option value="">Sắp xếp　/　Mới nhất</option>
          <option value="gia_tang">Giá tăng dần</option>
          <option value="gia_giam">Giá giảm dần</option>
        </select>
      </div>
      <div className="catalog-grid">
        <aside className="catalog-filters">{groups}</aside>
        <section id="results" ref={results} tabIndex={-1} aria-label="Kết quả sản phẩm" aria-busy={loading}>
          {activeFilters.length > 0 && (
            <div className="active-filters" aria-label="Bộ lọc đang dùng" role="group">
              {activeFilters.map(([key, value]) => (
                <button
                  key={key + '-' + value}
                  aria-label={'Bỏ lọc ' + filterText(key, value, categories, allKnownBrands)}
                  onClick={() => removeFilter(key, value)}
                >
                  {filterText(key, value, categories, allKnownBrands)} <X size={15} />
                </button>
              ))}
            </div>
          )}
          {loading && !rows.length ? (
            <p role="status">Đang tải sản phẩm…</p>
          ) : products.isError ? (
            <div role="alert">
              Không tải được danh sách. Kiểm tra bộ lọc hoặc thử lại.{' '}
              <button className="secondary" onClick={() => products.refetch()}>Thử lại</button>
            </div>
          ) : rows.length ? (
            <div className="products" inert={loading}>
              {rows.map((product) => <CatalogCard key={product.ma_san_pham} product={product} single={rows.length === 1} />)}
            </div>
          ) : (
            <Empty>
              <h2>Chưa có sản phẩm phù hợp</h2>Thử đổi từ khóa hoặc bỏ bớt điều kiện lọc.
              <button className="primary" onClick={clearFilters}>
                Xóa bộ lọc
              </button>
            </Empty>
          )}
          {!loading && !products.isError && meta && (
            <CatalogPagination page={meta.page} lastPage={meta.last_page} go={page => {
              change('page', String(page))
              requestAnimationFrame(viewResults)
            }} />
          )}
        </section>
      </div>
      {show && (
        <Modal title="Lọc sản phẩm" className="catalog-filter-dialog" onClose={() => setShow(false)}>
          <div className="catalog-filters">{groups}</div>
        </Modal>
      )}
    </main>
  )
}
