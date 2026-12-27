import { useEffect, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, Navigate, useLocation, useParams, useSearchParams } from 'react-router'
import { ArrowLeft, ChevronDown, ChevronLeft, ChevronRight, ImageOff, Pencil, Plus, RotateCcw, Star } from 'lucide-react'
import { SearchBox, Status } from '../../../components/UI'
import { ApiError } from '../../../lib/http'
import { formatPrice } from '../../catalog/sample'
import { Heading } from '../Layout'
import { productKeys, productQueries } from './queries'
import { productSorts, type Product, type ProductFilters, type ProductList } from './types'
import './products.css'

const path = '/admin/san-pham'
const sorts = { moi_nhat: 'Mới nhất', gia_tang: 'Giá tăng dần', gia_giam: 'Giá giảm dần', ten_tang: 'Tên A–Z' }

function validId(value: string | null) {
  return value && /^[1-9]\d{0,19}$/.test(value) && (value.length < 20 || value <= '18446744073709551615')
    ? value : undefined
}

function readFilters(params: URLSearchParams): ProductFilters {
  function flag(key: string) {
    const value = params.get(key)
    return value === '0' ? 0 : value === '1' ? 1 : undefined
  }
  function size(key: string, max: number, fallback: number) {
    const value = Number(params.get(key))
    return Number.isInteger(value) && value > 0 && value <= max ? value : fallback
  }
  return {
    q: params.get('q')?.trim().slice(0, 280) || undefined,
    ma_danh_muc: validId(params.get('ma_danh_muc')),
    ma_thuong_hieu: validId(params.get('ma_thuong_hieu')),
    trang_thai_ban: flag('trang_thai_ban'),
    noi_bat: flag('noi_bat'),
    sort: productSorts.find(key => key === params.get('sort')) ?? 'moi_nhat',
    page: size('page', 2147483647, 1),
    per_page: size('per_page', 50, 12),
  }
}

function ProductError({ error, retry }: { error: Error; retry: () => void }) {
  const status = error instanceof ApiError ? error.status : 0
  const message = status === 401 || status === 419 ? 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.'
    : status === 403 ? 'Bạn không có quyền quản lý sản phẩm.'
    : status === 404 ? 'Không tìm thấy sản phẩm.'
    : status === 0 ? 'Không thể kết nối máy chủ. Vui lòng kiểm tra kết nối.'
    : error.message
  return <div className="panel actions" role="alert">
    <span>{message}</span>
    {![401, 403, 404, 419, 422].includes(status) && <button className="secondary" onClick={retry}>Thử lại</button>}
  </div>
}

function Cover({ src }: { src: string | null }) {
  const [failed, setFailed] = useState(false)
  return src && !failed
    ? <img className="bike-image" src={src} alt="" loading="lazy" onError={() => setFailed(true)} />
    : <span className="missing-cover" aria-label="Chưa có ảnh"><ImageOff size={19} /></span>
}

function ProductRow({ item, search }: { item: Product; search: string }) {
  const url = path + '/' + item.ma_san_pham + search
  return (
    <tr>
      <td>
        <Link className="product-cell" to={url}>
          <Cover key={item.anh_dai_dien} src={item.anh_dai_dien} />
          <span>{item.ten_san_pham}<small>#{item.ma_san_pham}</small></span>
        </Link>
      </td>
      <td data-label="Danh mục">{item.danh_muc.ten_danh_muc}</td>
      <td data-label="Thương hiệu">{item.thuong_hieu.ten_thuong_hieu}</td>
      <td data-label="Giá cơ bản">{formatPrice(item.gia_co_ban)}</td>
      <td data-label="Biến thể">{item.so_bien_the}</td>
      <td data-label="Nổi bật">
        <Star size={17} fill={item.noi_bat ? 'currentColor' : 'none'} className={item.noi_bat ? 'featured' : 'muted'}
          role="img" aria-label={item.noi_bat ? 'Nổi bật' : 'Không nổi bật'} />
      </td>
      <td data-label="Trạng thái"><Status>{item.trang_thai_ban ? 'Đang bán' : 'Ngừng bán'}</Status></td>
      <td>
        <Link className="icon-button" to={url} aria-label={'Chỉnh sửa ' + item.ten_san_pham}><Pencil size={17} /></Link>
      </td>
    </tr>
  )
}

type Options = Map<string, string>
function IdFilter({ label, value, options, change }: {
  label: string; value?: string; options: Options; change: (value: string) => void
}) {
  const [manual, setManual] = useState(false)
  if (manual) {
    return (
      <form className="actions" onSubmit={event => {
        event.preventDefault()
        const input = event.currentTarget.elements.namedItem('id')
        if (!(input instanceof HTMLInputElement)) return
        input.setCustomValidity(validId(input.value) ? '' : 'Mã nằm ngoài phạm vi cho phép.')
        if (input.reportValidity()) {
          change(input.value)
          setManual(false)
        }
      }}>
        <input name="id" onInput={e => e.currentTarget.setCustomValidity('')} required inputMode="numeric" pattern="[1-9][0-9]{0,19}" maxLength={20}
          aria-label={'Mã ' + label} placeholder={'Mã ' + label} defaultValue={value} />
        <button className="chip">Lọc</button>
        <button type="button" className="link" onClick={() => setManual(false)}>Hủy</button>
      </form>
    )
  }
  return (
    <label className="select">
      <select aria-label={label} value={value ?? ''} onChange={event => {
        const id = event.target.value
        if (id === 'manual') setManual(true)
        else change(id)
      }}>
        <option value="">{label}</option>
        {value && !options.has(value) && <option value={value}>{label} #{value}</option>}
        {[...options].map(([id, name]) => <option key={id} value={id}>{name}</option>)}
        <option value="manual">Nhập mã khác…</option>
      </select>
      <ChevronDown size={16} />
    </label>
  )
}

export function Products() {
  const [params, setParams] = useSearchParams()
  const { search, key } = useLocation()
  const filters = readFilters(params)
  const [draft, setDraft] = useState({ key, value: filters.q ?? '' })
  if (draft.key !== key) setDraft({ key, value: filters.q ?? '' })
  const term = draft.value
  const q = term.trim().slice(0, 280)
  const [reset, setReset] = useState(0)
  const client = useQueryClient()
  const { data, error, isFetching, isPending, isPaused, refetch } = useQuery(productQueries.list(filters))
  const categories: Options = new Map()
  const brands: Options = new Map()
  // Chưa có API phân loại. Tận dụng các trang A06 đã tải, không quét thêm trang.
  for (const [, result] of client.getQueriesData<ProductList>({ queryKey: productKeys.lists })) {
    for (const item of result?.data ?? []) {
      categories.set(item.ma_danh_muc, item.danh_muc.ten_danh_muc)
      brands.set(item.ma_thuong_hieu, item.thuong_hieu.ten_thuong_hieu)
    }
  }

  function change(key: keyof ProductFilters, value: string) {
    const next = new URLSearchParams(params)
    if (value) next.set(key, value)
    else next.delete(key)
    if (q) next.set('q', q)
    else next.delete('q')
    if (key !== 'page' || q !== (filters.q ?? '')) next.delete('page')
    setParams(next)
  }

  useEffect(() => {
    if (q === (filters.q ?? '')) return
    const timer = setTimeout(() => {
      const next = new URLSearchParams(params)
      if (q) next.set('q', q)
      else next.delete('q')
      next.delete('page')
      setParams(next, { replace: true })
    }, 350)
    return () => clearTimeout(timer)
  }, [q, filters.q, params, setParams])

  const meta = data?.meta
  const last = Math.max(1, meta?.last_page ?? 1)
  if (meta && meta.page > last && !isFetching && !error) {
    const next = new URLSearchParams(params)
    next.set('page', String(last))
    return <Navigate replace to={{ search: next.toString() }} />
  }

  const filtered = !!(filters.q || filters.ma_danh_muc || filters.ma_thuong_hieu ||
    filters.trang_thai_ban !== undefined || filters.noi_bat !== undefined)
  const page = meta?.page ?? 1
  const pages = [...new Set([1, page - 1, page, page + 1, last])].filter(n => n >= 1 && n <= last)
  const sizes = [...new Set([6, 12, 24, 50, filters.per_page ?? 12])].sort((a, b) => a - b)
  return (
    <>
      <Heading action={<Link className="primary" to={path + '/them' + search}><Plus size={18} />Thêm sản phẩm</Link>}>
        Sản phẩm
      </Heading>
      <section className="table-wrap product-list" aria-label="Danh sách sản phẩm">
        <div className="table-controls">
          <SearchBox placeholder="Tìm theo tên hoặc đường dẫn" value={term} onChange={value => setDraft({ key, value })} />
          <label className="select">
            <select aria-label="Sắp xếp" value={filters.sort} onChange={e => change('sort', e.target.value)}>
              {productSorts.map(sort => <option key={sort} value={sort}>{sorts[sort]}</option>)}
            </select><ChevronDown size={16} />
          </label>
          <button className="secondary" onClick={() => { setReset(reset + 1); setParams({}) }}>
            <RotateCcw size={16} /> Xóa bộ lọc
          </button>
        </div>
        <div className="table-controls" key={reset}>
          <IdFilter label="Danh mục" value={filters.ma_danh_muc} options={categories} change={id => change('ma_danh_muc', id)} />
          <IdFilter label="Thương hiệu" value={filters.ma_thuong_hieu} options={brands} change={id => change('ma_thuong_hieu', id)} />
          <label className="select">
            <select aria-label="Trạng thái bán" value={String(filters.trang_thai_ban ?? '')} onChange={e => change('trang_thai_ban', e.target.value)}>
              <option value="">Trạng thái bán</option><option value="1">Đang bán</option><option value="0">Ngừng bán</option>
            </select><ChevronDown size={16} />
          </label>
          <label className="select">
            <select aria-label="Nổi bật" value={String(filters.noi_bat ?? '')} onChange={e => change('noi_bat', e.target.value)}>
              <option value="">Tất cả mức nổi bật</option><option value="1">Nổi bật</option><option value="0">Không nổi bật</option>
            </select><ChevronDown size={16} />
          </label>
        </div>
        {error ? <ProductError error={error} retry={() => refetch()} /> :
          <div className="admin-table" aria-busy={isFetching}>
            {isPaused ? <p role="alert">Đang ngoại tuyến. Danh sách sẽ tải khi có kết nối.</p> : isPending ? <p role="status">Đang tải sản phẩm…</p> : data && (
              <>
                {isFetching && <p role="status">Đang cập nhật danh sách…</p>}
                {data.data.length ? (
                  <div className="table-scroll">
                    <table>
                      <thead><tr>
                        <th>Sản phẩm</th><th>Danh mục</th><th>Thương hiệu</th><th>Giá cơ bản</th>
                        <th>Biến thể</th><th>Nổi bật</th><th>Trạng thái</th><th aria-label="Thao tác" />
                      </tr></thead>
                      <tbody>{data.data.map(item => <ProductRow key={item.ma_san_pham} item={item} search={search} />)}</tbody>
                    </table>
                  </div>
                ) : <p role="status">{filtered ? 'Không tìm thấy sản phẩm phù hợp.' : 'Chưa có sản phẩm.'}</p>}
                <div className="row pagination">
                  <small>{data.meta.total.toLocaleString('vi-VN')} sản phẩm</small>
                  <div className="actions">
                    <select aria-label="Số sản phẩm mỗi trang" value={data.meta.per_page} onChange={e => change('per_page', e.target.value)}>
                      {sizes.map(size => <option key={size} value={size}>{size} / trang</option>)}
                    </select>
                    <button className="chip" aria-label="Trang trước" disabled={data.meta.page <= 1}
                      onClick={() => change('page', String(data.meta.page - 1))}><ChevronLeft size={16} /></button>
                    {pages.map((n, i) => (
                      <span key={n}>
                        {n - pages[i - 1] > 1 && '… '}
                        <button className="chip" aria-pressed={n === page} aria-label={'Trang ' + n}
                          onClick={() => change('page', String(n))}>{n}</button>
                      </span>
                    ))}
                    <button className="chip" aria-label="Trang sau" disabled={data.meta.page >= last}
                      onClick={() => change('page', String(data.meta.page + 1))}><ChevronRight size={16} /></button>
                  </div>
                </div>
              </>
            )}
          </div>}
      </section>
    </>
  )
}

export function ProductPreview() {
  const { id = '' } = useParams()
  const { search } = useLocation()
  const valid = !!validId(id)
  const { data, error, refetch } = useQuery({ ...productQueries.detail(id), enabled: valid })
  return (
    <>
      <Heading>Sản phẩm</Heading>
      <Link className="actions link" to={path + search}><ArrowLeft size={16} /> Danh sách sản phẩm</Link>
      {!valid ? <p role="alert">Mã sản phẩm không hợp lệ.</p> : error ? <ProductError error={error} retry={() => refetch()} /> :
        data ? <section className="panel">
          <h3>{data.ten_san_pham} · #{data.ma_san_pham}</h3>
          <p>{data.danh_muc.ten_danh_muc} · {data.thuong_hieu.ten_thuong_hieu} · {formatPrice(data.gia_co_ban)}</p>
          <p className="muted">Chỉ xem thông tin. Chức năng chỉnh sửa chưa khả dụng.</p>
        </section> : <p role="status">Đang tải sản phẩm…</p>}
    </>
  )
}

