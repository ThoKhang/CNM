import { useQuery } from '@tanstack/react-query'
import { useRef, useState } from 'react'
import { SlidersHorizontal, X } from 'lucide-react'
import { Navigate, useSearchParams } from 'react-router'
import { Modal } from '../../components/Modal'
import { Crumb, Empty, SearchBox } from '../../components/UI'
import { http } from '../../lib/http'
import { CatalogCard } from './CatalogCard'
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
  const [show, setShow] = useState(false)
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
  const rows = loading ? [] : products.data?.data ?? []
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
    const next = new URLSearchParams(params)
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
    setParams(next, { replace })
  }
  function removeFilter(key: string, value: string) {
    const next = new URLSearchParams(params)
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
    setParams(next)
  }
  const activeFilters: [string, string][] = [
    ...Array.from(params).filter(
      ([key, value]) =>
        ['danh_muc', 'mau', 'khung', 'banh', 'gia', 'gia_tu', 'gia_den', 'con_hang'].includes(key) &&
        !(key === 'danh_muc' && value === root),
    ),
    ...selectedBrandSlugs.map((brandSlug): [string, string] => ['thuong_hieu', brandSlug]),
  ]
  const chips = (title: string, key: 'mau' | 'khung' | 'banh', options: string[]) => {
    const values = [...new Set([...options, ...params.getAll(key)])]
    if (!values.length) return null
    if (key === 'khung') values.sort(compareSizes)
    return (
      <fieldset className={'filter-' + key}>
        <legend>{title}</legend>
        <div className="filter-choices">
          {values.map((v) => (
            <button
              key={v}
              className="chip"
              aria-pressed={params.has(key, v)}
              onClick={() => change(key, v, true)}
            >
              {key === 'mau' && <ColorDot name={v} />}
              {key === 'banh' ? wheelLabel(v) : v}
            </button>
          ))}
        </div>
      </fieldset>
    )
  }
  const groups = (
    <>
      <div className="row">
        <h3>Bộ lọc</h3>
        <button className="link" onClick={() => setParams({})}>
          Xóa lọc
        </button>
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
        <fieldset>
          <legend>{accessories ? 'Loại phụ kiện' : 'Dòng xe'}</legend>
          {children.map((c) => (
            <label key={c.ma_danh_muc}>
              <input
                type="checkbox"
                checked={params.has('danh_muc', c.duong_dan_tinh)}
                onChange={() => change('danh_muc', c.duong_dan_tinh, true)}
              />
              {c.ten_danh_muc}
            </label>
          ))}
        </fieldset>
      )}
      {[
        ['Thương hiệu', catalogBrands],
        ['Xe minh họa 3D', demoBrands],
      ].map(([title, items]) =>
        (items as BrandOption[]).length > 0 && (
          <fieldset key={title as string} className="filter-brands">
            <legend>{title as string}</legend>
            {(items as BrandOption[]).map((brand) => (
              <label key={brand.ma_thuong_hieu}>
                <input
                  type="checkbox"
                  checked={selectedBrandSet.has(brand.duong_dan_tinh)}
                  onChange={() => change('thuong_hieu', brand.duong_dan_tinh, true)}
                />
                <span>{brand.ten_thuong_hieu}</span>
              </label>
            ))}
          </fieldset>
        ),
      )}
      <fieldset className="price-filter">
        <legend>Khoảng giá (₫)</legend>
        <label>
          Từ
          <input type="number" min={0} value={params.get('gia_tu') || ''} onChange={(e) => change('gia_tu', e.target.value)} />
        </label>
        <label>
          Đến
          <input type="number" min={0} value={params.get('gia_den') || params.get('gia') || ''} onChange={(e) => change('gia_den', e.target.value)} />
        </label>
      </fieldset>
      {chips('Màu sắc', 'mau', meta?.bo_loc.mau ?? [])}
      {!accessories && chips('Khung xe', 'khung', meta?.bo_loc.khung ?? [])}
      {!accessories && chips('Bánh xe', 'banh', meta?.bo_loc.banh ?? [])}
      <label className="actions">
        <input
          type="checkbox"
          checked={params.has('con_hang')}
          onChange={() => change('con_hang', params.has('con_hang') ? '' : '1')}
        />
        Chỉ hiện sản phẩm còn hàng
      </label>
      <button
        className="primary"
        onClick={() => {
          setShow(false)
          document.getElementById('results')?.scrollIntoView({ block: 'start' })
        }}
      >
        Áp dụng bộ lọc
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
          placeholder={accessories ? 'Tên hoặc mã phụ kiện' : 'Tên xe hoặc mã sản phẩm'}
          value={term}
          onChange={(v) => change('q', v)}
        />
        {!loading && !products.isError && <strong aria-live="polite">{meta?.total ?? 0} sản phẩm</strong>}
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
        <aside className="filters">{groups}</aside>
        <section id="results">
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
          {loading ? (
            <p role="status">Đang tải sản phẩm…</p>
          ) : products.isError ? (
            <div role="alert">
              Không tải được danh sách. Kiểm tra bộ lọc hoặc thử lại.{' '}
              <button className="secondary" onClick={() => products.refetch()}>Thử lại</button>
            </div>
          ) : rows.length ? (
            <div className="products">
              {rows.map((product) => <CatalogCard key={product.ma_san_pham} product={product} single={rows.length === 1} />)}
            </div>
          ) : (
            <Empty>
              <h2>Chưa có sản phẩm phù hợp</h2>Thử đổi từ khóa hoặc bỏ bớt điều kiện lọc.
              <button className="primary" onClick={() => setParams({})}>
                Xóa bộ lọc
              </button>
            </Empty>
          )}
          {!loading && !products.isError && meta && (meta.last_page > 1 || meta.page > 1) && (
            <nav className="actions" aria-label="Phân trang sản phẩm">
              <button className="secondary" disabled={meta.page <= 1}
                onClick={() => change('page', String(Math.min(meta.page - 1, meta.last_page)))}>Trang trước</button>
              <span>Trang {meta.page} / {meta.last_page}</span>
              <button className="secondary" disabled={meta.page >= meta.last_page}
                onClick={() => change('page', String(meta.page + 1))}>Trang sau</button>
            </nav>
          )}
        </section>
      </div>
      {show && (
        <Modal title="Lọc sản phẩm" onClose={() => setShow(false)}>
          <div className="filters">{groups}</div>
        </Modal>
      )}
    </main>
  )
}
