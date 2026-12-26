import { useQuery } from '@tanstack/react-query'
import { useRef, useState } from 'react'
import { Box, SlidersHorizontal } from 'lucide-react'
import { Link, useSearchParams } from 'react-router'
import { Modal } from '../../components/Modal'
import { Crumb, Empty, SearchBox } from '../../components/UI'
import { http } from '../../lib/http'
import { Favorite } from './ShopPanels'
import { catalogRequest, type BrandOption, type CategoryOption } from './catalogApi'
import { gallery, type ProductData } from './productSelection'
import { formatPrice, previewBike } from './sample'
import { useProductListing, useSettledSearch } from './useCatalog'
import './catalog.css'

export { Storefront } from './Home'

function CatalogCard({ product }: { product: ProductData }) {
  const sku = product.bien_the[0]
  const photo = gallery(product, sku)[0]
  const details = new URLSearchParams({ ma_bien_the: sku.ma_bien_the })
  const preview = previewBike(product.duong_dan_tinh)
  return (
    <article className="product-card">
      <Link to={'/san-pham/' + product.duong_dan_tinh + '?' + details}>
        <div className="photo">
          {photo && <img className="bike-image" src={photo.duong_dan_anh} alt={product.ten_san_pham} />}
        </div>
        <div className="row muted"><span>{product.danh_muc.ten_danh_muc}</span></div>
        <h3>{product.ten_san_pham}</h3>
        <strong className="price">{formatPrice(sku.gia_ban)}</strong>
        <div className="spec">{sku.ma_sku} · {sku.so_luong_ton > 0 ? 'Còn hàng' : 'Hết hàng'}</div>
      </Link>
      {preview && <Favorite bike={preview} />}
      {preview?.wheel && (
        <Link className="card-view" to={'/xe-3d/' + preview.id} aria-label={'Xem 3D ' + product.ten_san_pham}>
          <Box size={15} /> 3D
        </Link>
      )}
    </article>
  )
}

export function Catalog({ accessories = false }: { accessories?: boolean }) {
  const [params, setParams] = useSearchParams()
  const [show, setShow] = useState(false)
  const term = params.get('q') || ''
  const lastTyping = useRef(0)
  const request = catalogRequest(params, accessories)
  const settled = useSettledSearch(term)
  const products = useProductListing(request, settled)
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
  const categories = categoryQuery.data ?? []
  const brands = brandQuery.data ?? []
  const meta = products.data?.meta
  const loading = !settled || products.isPending || products.isPlaceholderData
  const rows = loading ? [] : products.data?.data ?? []
  const selected = categories.find((item) => item.duong_dan_tinh === params.get('danh_muc'))

  function change(key: string, value: string, multiple = false) {
    const next = new URLSearchParams(params)
    if (key !== 'page') next.delete('page')
    if (key === 'sort') next.delete('sap_xep')
    if (key === 'gia_den') next.delete('gia')
    if (key === 'thuong_hieu' && next.has('hang')) {
      for (const brand of next.getAll('hang')) next.append('thuong_hieu', brand.toLowerCase())
      next.delete('hang')
    }
    if (multiple) {
      if (next.has(key, value)) next.delete(key, value)
      else next.append(key, value)
    } else if (value) next.set(key, value)
    else next.delete(key)
    const now = Date.now()
    const replace = key === 'q' && now - lastTyping.current < 250
    lastTyping.current = key === 'q' ? now : 0
    setParams(next, { replace })
  }
  const chips = (title: string, key: string, options: string[]) => (
    <fieldset>
      <legend>{title}</legend>
      <div className="actions">
        {[...new Set([...options, ...params.getAll(key)])].map((v) => (
          <button
            key={v}
            className="chip"
            aria-pressed={params.has(key, v)}
            onClick={() => change(key, v, true)}
          >
            {v}
          </button>
        ))}
      </div>
    </fieldset>
  )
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
      {!accessories && (
        <fieldset>
          <legend>Danh mục</legend>
          {categories.map((c) => (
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
      <fieldset>
        <legend>Thương hiệu</legend>
        {brands.map((brand) => (
          <label key={brand.ma_thuong_hieu}>
            <input type="checkbox"
              checked={params.has('thuong_hieu', brand.duong_dan_tinh) ||
                params.getAll('hang').some((item) => item.toLowerCase() === brand.duong_dan_tinh)}
              onChange={() => change('thuong_hieu', brand.duong_dan_tinh, true)}
            />
            {brand.ten_thuong_hieu}
          </label>
        ))}
      </fieldset>
      <fieldset>
        <legend>Khoảng giá</legend>
        <label>
          Từ
          <input type="number" min={0} value={params.get('gia_tu') || ''} onChange={(e) => change('gia_tu', e.target.value)} />
        </label>
        <label>
          Đến
          <input type="number" min={0} value={params.get('gia_den') || params.get('gia') || ''} onChange={(e) => change('gia_den', e.target.value)} />
        </label>
      </fieldset>
      {!accessories && (
        <>
          {chips('Màu sắc', 'mau', meta?.bo_loc.mau ?? [])}
          {chips('Khung xe', 'khung', meta?.bo_loc.khung ?? [])}
          {chips('Bánh xe', 'banh', meta?.bo_loc.banh ?? [])}
        </>
      )}
      <label className="actions">
        <input
          type="checkbox"
          checked={params.has('con_hang')}
          onChange={() => change('con_hang', params.has('con_hang') ? '' : '1')}
        />
        Chỉ hiện xe còn hàng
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
      <Crumb>{accessories ? 'Phụ kiện' : 'Xe đạp'}</Crumb>
      <h1 className="display">
        {accessories ? 'Phụ kiện' : params.getAll('danh_muc').length === 1 && selected ? selected.ten_danh_muc : 'Xe đạp & phụ kiện'}
      </h1>
      <div className="find-row">
        <SearchBox
          placeholder="Tên xe hoặc mã sản phẩm"
          value={term}
          onChange={(v) => change('q', v)}
        />
        {!loading && !products.isError && <strong aria-live="polite">{meta?.total ?? 0} sản phẩm</strong>}
        <button className="secondary mobile" onClick={() => setShow(true)}>
          <SlidersHorizontal size={18} />
          Lọc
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
          {loading ? (
            <p role="status">Đang tải sản phẩm…</p>
          ) : products.isError ? (
            <div role="alert">
              Không tải được danh sách. Kiểm tra bộ lọc hoặc thử lại.{' '}
              <button className="secondary" onClick={() => products.refetch()}>Thử lại</button>
            </div>
          ) : rows.length ? (
            <div className="products">
              {rows.map((product) => <CatalogCard key={product.ma_san_pham} product={product} />)}
            </div>
          ) : (
            <Empty>
              <h2>Chưa tìm thấy xe phù hợp</h2>Hãy tăng mức giá hoặc bỏ bớt điều kiện lọc.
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
