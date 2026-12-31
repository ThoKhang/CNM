import { useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { isAxiosError } from 'axios'
import { Box, Expand, Headset, Info, ShoppingBag, Zap } from 'lucide-react'
import { Link, Navigate, useLocation, useNavigate, useParams, useSearchParams } from 'react-router'
import { Modal } from '../../components/Modal'
import { Crumb, Quantity, Stars, Status } from '../../components/UI'
import { useDemo } from '../../demo'
import { http } from '../../lib/http'
import { loginRedirect } from '../auth/loginRedirect'
import { CartApiError, cartApi, isDemoCart } from '../cart/api'
import { useCartMutation } from '../cart/queries'
import { fetchProductReviews } from '../orders/reviewApi'
import { Favorite } from './ShopPanels'
import { Explore } from './Explore'
import { ColorDot } from './ColorDot'
import { wheelLabel } from './catalogApi'
import { Viewer } from '../studio/Viewer'
import { formatPrice, setQuantity, variants, previewBike, type Bike } from './sample'
import {
  choices,
  dimensions,
  gallery,
  purchase,
  selectSku,
  type Photo,
  type ProductData,
  type Sku,
} from './productSelection'

function useProductApi<T>(slug: string, suffix = '') {
  return useQuery({
    queryKey: ['products', slug, suffix],
    queryFn: async ({ signal }) => {
      const response = await http.get<{ data: T }>(
        '/api/v1/products/' + encodeURIComponent(slug) + suffix,
        {
          signal,
        },
      )
      return response.data.data
    },
    retry: false,
  })
}

function Retry({ retry }: { retry: () => void }) {
  return (
    <div className="actions" role="alert">
      Không tải được dữ liệu sản phẩm.
      <button className="secondary" onClick={retry}>
        Thử lại
      </button>
    </div>
  )
}

export function Product() {
  const { slug = '' } = useParams()
  const query = useProductApi<ProductData>(slug)
  const [params, setParams] = useSearchParams()
  if (query.isPending)
    return (
      <main className="container page" role="status">
        Đang tải sản phẩm…
      </main>
    )
  const model = previewBike(slug)
  if (
    query.isError &&
    model &&
    isAxiosError(query.error) &&
    (!query.error.response || query.error.response.status === 404)
  ) {
    // Chỉ chuyển sang slug của ProductDemoSeeder khi thiếu xe phòng 3D.
    if (slug === 'di-hoc-01' && query.error.response?.status === 404) {
      return <Navigate replace to={{ pathname: '/san-pham/xe-mau-di-hoc-01', search: params.toString() }} />
    }
    // A static model is safe to explore even if price and inventory cannot be confirmed.
    return (
      <main className="container page product-preview">
        <Crumb>
          <Link to={model.wheel ? '/xe-dap?danh_muc=' + model.category.slug : '/phu-kien'}>
            {model.category.name}
          </Link>{' '}
          / {model.name}
        </Crumb>
        <div className="detail">
          <Gallery
            photos={[
              {
                ma_hinh_anh: model.id,
                ma_bien_the: null,
                duong_dan_anh: '/images/' + model.image + '.jpg',
                la_anh_chinh: true,
                thu_tu_hien_thi: 0,
              },
            ]}
            zoom={params.has('zoom')}
            name={model.name}
            model={model.wheel ? model : undefined}
          />
          <div className="config">
            <div className="row">
              <h4>
                {model.brand} / {model.category.name}
              </h4>
              <Favorite bike={model} />
            </div>
            <h1 className="display">{model.name}</h1>
            <p>{model.description}</p>
            <dl className="preview-specs">
              <div>
                <dt>{model.wheel ? 'Khung xe' : 'Chất liệu'}</dt>
                <dd>{model.material}</dd>
              </div>
              {model.wheel && (
                <div>
                  <dt>Bánh xe</dt>
                  <dd>{model.wheel}</dd>
                </div>
              )}
              <div>
                <dt>Màu sắc</dt>
                <dd>
                  <i className="color-dot" style={{ background: model.swatch }} />
                  {model.color}
                </dd>
              </div>
            </dl>
            <div className="preview-status">
              <Info size={18} />
              <p className="preview-caption" role="status">
                Bản xem trước · Chưa lấy được giá và tồn kho từ cửa hàng.{' '}
                <button className="link" disabled={query.isFetching} onClick={() => query.refetch()}>
                  {query.isFetching ? 'Đang tải…' : 'Thử lại'}
                </button>
              </p>
            </div>
            <div className="preview-actions">
              {model.wheel && (
                <Link className="primary" to={'/xe-3d/' + model.id}>
                  <Box size={18} /> Phòng xe 3D
                </Link>
              )}
              <Link className={model.wheel ? 'secondary' : 'primary'} to="/tu-van?phien=moi">
                <Headset size={18} /> Tư vấn sản phẩm
              </Link>
            </div>
          </div>
        </div>
        <Explore />
      </main>
    )
  }
  if (query.isError)
    return (
      <main className="container page">
        {isAxiosError(query.error) && query.error.response?.status === 404 ? (
          <h1>Không tìm thấy sản phẩm</h1>
        ) : (
          <Retry retry={() => query.refetch()} />
        )}
        <Link className="link" to="/xe-dap">
          Về danh sách xe
        </Link>
      </main>
    )
  const product = query.data
  const active = selectSku(product.bien_the, params)
  const specs = Object.entries(product.thong_so_ky_thuat ?? {})
  const accessory = product.bien_the.every(
    (v) => v.kich_thuoc_khung === 'khong_ap_dung' && v.kich_thuoc_banh === 'khong_ap_dung',
  )
  const category = product.danh_muc
  return (
    <main className="container page">
      <Crumb>
        <Link to={accessory ? '/phu-kien' : '/xe-dap?danh_muc=' + category.duong_dan_tinh}>
          {category.ten_danh_muc}
        </Link>
        <span>/</span>
        {product.ten_san_pham}
      </Crumb>
      <div className="detail">
        <Gallery
          key={active?.ma_bien_the}
          model={
            model?.wheel && active && model.variants.some((v) => v.sku === active.ma_sku)
              ? model
              : undefined
          }
          illustrative={active?.hinh_anh.length === 0}
          photos={active ? gallery(product, active) : product.hinh_anh}
          name={product.ten_san_pham}
          zoom={params.has('zoom')}
        />
        <div className="config">
          <h4>
            {product.thuong_hieu.ten_thuong_hieu}　/　{category.ten_danh_muc}
          </h4>
          <h1 className="display">{product.ten_san_pham}</h1>
          {active ? (
            <>
              <div className="actions" aria-live="polite">
                <strong className="price">{formatPrice(active.gia_ban)}</strong>
                <Status>
                  {active.so_luong_ton ? 'Còn ' + active.so_luong_ton + ' sản phẩm' : 'Hết hàng'}
                </Status>
              </div>
              <p className="muted">SKU　{active.ma_sku}</p>
              <hr />
              {dimensions.map(([field, label], index) => {
                const options = choices(product.bien_the, active, index)
                if (!options.size) return null
                return (
                  <div role="group" aria-label={label} key={field}>
                    <strong>{label}</strong>
                    <div className="actions sku-options">
                      {Array.from(options, ([value, row]) => (
                        <button
                          className="chip"
                          key={value}
                          aria-pressed={active[field] === value}
                          onClick={() => {
                            if (active[field] !== value)
                              setParams({ ma_bien_the: row.ma_bien_the }, { replace: true })
                          }}
                        >
                          {field === 'mau_sac' && <ColorDot name={value} />}
                          {field === 'kich_thuoc_banh' ? wheelLabel(value) : value}
                        </button>
                      ))}
                    </div>
                  </div>
                )
              })}
              {isDemoCart
                ? <DemoPurchase key={active.ma_bien_the} product={product} active={active} />
                : <Purchase key={active.ma_bien_the} product={product} active={active} />}
            </>
          ) : (
            <div role="alert">
              <p>Cấu hình này không còn được bán.</p>
              <button className="secondary" onClick={() => setParams({}, { replace: true })}>
                Chọn lại cấu hình
              </button>
            </div>
          )}
        </div>
      </div>
      <section className="details pair">
        <div>
          <h2>Mô tả</h2>
          <p>{product.mo_ta_chi_tiet || 'Chưa có mô tả.'}</p>
        </div>
        <div>
          <h2>Thông số kỹ thuật</h2>
          {!specs.length && <p>Chưa có thông số.</p>}
          {specs.map(([key, value]) => (
            <div key={key} className="row">
              {key.replaceAll('_', ' ')}
              <strong>{typeof value === 'object' ? JSON.stringify(value) : String(value)}</strong>
            </div>
          ))}
        </div>
      </section>
      <Reviews product={product} />
      <Related slug={slug} />
    </main>
  )
}

function Gallery({
  photos,
  illustrative,
  name,
  zoom,
  model,
}: {
  photos: Photo[]
  illustrative?: boolean
  name: string
  zoom: boolean
  model?: Bike
}) {
  const [is3D, show3D] = useState(false)
  const [selected, select] = useState('')
  const [open, setOpen] = useState(zoom)
  const photo = photos.find((item) => item.ma_hinh_anh === selected) ?? photos[0]
  if (!photo && model) return <Viewer bike={model} />
  if (!photo) return <p className="muted">Chưa có ảnh sản phẩm.</p>
  return (
    <div>
      {is3D && model ? (
        <Viewer bike={model} />
      ) : (
        <button className="photo main-image" aria-label="Phóng to ảnh" onClick={() => setOpen(true)}>
          <img key={photo.ma_hinh_anh} className="bike-image" src={photo.duong_dan_anh} alt={name} />
          <Expand size={22} />
        </button>
      )}
      {!is3D && illustrative && <p className="preview-caption">Ảnh minh họa của sản phẩm</p>}
      {(model || photos.length > 1) && (
        <div className="actions thumb">
          {model && (
            <button className="view-button" aria-pressed={is3D} onClick={() => show3D(!is3D)}>
              <Box size={19} /> {is3D ? 'Xem ảnh' : 'Xem 3D'}
            </button>
          )}
          {photos.map((item, index) => (
            <button
              key={item.ma_hinh_anh}
              aria-label={'Xem ảnh ' + (index + 1)}
              aria-pressed={!is3D && photo === item}
              onClick={() => {
                show3D(false)
                select(item.ma_hinh_anh)
              }}
            >
              <img className="bike-image" src={item.duong_dan_anh} alt="" />
            </button>
          ))}
        </div>
      )}
      {is3D && (
        <p className="preview-caption">Mô hình minh họa · Kéo để xoay, nhấn + hoặc − để thu phóng.</p>
      )}
      {open && (
        <Modal title={name} onClose={() => setOpen(false)}>
          <div className="zoom">
            <img className="bike-image" src={photo.duong_dan_anh} alt={name} />
          </div>
        </Modal>
      )}
    </div>
  )
}

function Purchase({ product, active }: { product: ProductData; active: Sku }) {
  const location = useLocation()
  const navigate = useNavigate()
  const mutation = useCartMutation()
  const running = useRef(false)
  const [requested, setRequested] = useState(1)
  const qty = Math.min(requested, active.so_luong_ton)
  const line = purchase(product.bien_the, active.ma_bien_the, qty)
  const busy = mutation.isPending
  const favoriteBike = variants.find((variant) => variant.sku === active.ma_sku)?.bike

  function add() {
    if (!line || running.current) return
    running.current = true
    mutation.mutate(() => cartApi.add(line), {
      onSuccess: () => navigate('/gio-hang'),
      onSettled: () => { running.current = false },
    })
  }

  return (
    <>
      {qty > 0 && (
        <div className="row">
          Số lượng
          <Quantity qty={qty} max={active.so_luong_ton} set={setRequested} disabled={busy} />
          {favoriteBike && <Favorite bike={favoriteBike} />}
        </div>
      )}
      <div className="pair">
        <button className="secondary" disabled={!line || busy} onClick={add}>
          <ShoppingBag size={18} /> {busy ? 'Đang thêm vào giỏ…' : 'Thêm vào giỏ'}
        </button>
        <button className="primary" disabled={!line || busy} onClick={() => {
          if (!line || running.current) return
          const params = new URLSearchParams({ ma_bien_the: line.ma_bien_the, sl: String(line.so_luong) })
          navigate(`/thanh-toan/mua-ngay/${encodeURIComponent(product.duong_dan_tinh)}?${params}`)
        }}><Zap size={18} /> Mua ngay</button>
      </div>
      {mutation.error && (
        <p role="alert" className="danger">
          {mutation.error.message}
          {mutation.error instanceof CartApiError && mutation.error.status === 401 && (
            <> <Link className="link" {...loginRedirect(location)}>Đăng nhập</Link></>
          )}
        </p>
      )}
    </>
  )
}

function DemoPurchase({ product, active }: { product: ProductData; active: Sku }) {
  const { bag, setBag } = useDemo()
  const nav = useNavigate()
  const [requested, setQuantityRequested] = useState(1)
  const qty = Math.min(requested, active.so_luong_ton)
  const line = purchase(product.bien_the, active.ma_bien_the, qty)
  // The current checkout and cart resolve demo rows by code. Never substitute another SKU.
  const demo = variants.find(
    (v) => v.sku === active.ma_sku && v.price === active.gia_ban && v.stock === active.so_luong_ton,
  )
  const inCart = bag.find((item) => item.sku === active.ma_sku)?.quantity ?? 0
  const overLimit = inCart + qty > active.so_luong_ton
  function buy(now: boolean) {
    if (!line || !demo) return
    if (now) {
      nav(
        '/thanh-toan?' +
          new URLSearchParams({
            sku: active.ma_sku,
            ma_bien_the: line.ma_bien_the,
            sl: String(line.so_luong),
          }),
      )
    } else if (!overLimit) {
      setBag(
        setQuantity(bag, active.ma_sku, inCart + line.so_luong).map((item) =>
          item.sku === active.ma_sku ? { ...item, checked: true, ma_bien_the: line.ma_bien_the } : item,
        ),
      )
      nav('/gio-hang')
    }
  }
  return (
    <>
      {qty > 0 && (
        <div className="row">
          Số lượng
          <Quantity qty={qty} max={active.so_luong_ton} set={setQuantityRequested} />
          {demo && <Favorite bike={demo.bike} />}
        </div>
      )}
      <div className="pair">
        <button className="secondary" disabled={!demo || !line || overLimit} onClick={() => buy(false)}>
          <ShoppingBag size={18} />
          Thêm vào giỏ
        </button>
        <button className="primary" disabled={!demo || !line} onClick={() => buy(true)}>
          <Zap size={18} />
          Mua ngay
        </button>
      </div>
      {qty > 0 && (
        <p className="muted">
          {!demo
            ? 'Cấu hình này chưa hỗ trợ mua thử.'
            : 'Giỏ hàng và mua ngay chỉ là bản thử, chưa tạo đơn thật.'}
          {overLimit && (
            <>
              {' '}
              Đã có {inCart} trong{' '}
              <Link className="link" to="/gio-hang">
                giỏ hàng
              </Link>
              , không thể thêm quá tồn kho.
            </>
          )}
        </p>
      )}
    </>
  )
}

function Reviews({ product }: { product: ProductData }) {
  const [starFilter, setStarFilter] = useState<number | undefined>(undefined)
  const [page, setPage] = useState(1)
  const query = useQuery({
    queryKey: ['product-reviews', product.duong_dan_tinh, starFilter ?? 'all', page],
    queryFn: () => fetchProductReviews(product.duong_dan_tinh, { so_sao: starFilter, page }),
  })
  const summary = query.data?.summary
  const meta = query.data?.meta
  const rows = query.data?.data ?? []

  function selectStar(star: number | undefined) {
    setStarFilter(star)
    setPage(1)
  }

  return (
    <section id="danh-gia" className="details">
      <h2>Đánh giá</h2>
      {summary && (
        <div className="actions">
          <strong>{summary.so_sao_trung_binh.toFixed(1)} / 5</strong>
          <Stars value={Math.round(summary.so_sao_trung_binh)} />
          <span className="muted">({summary.tong_danh_gia} đánh giá)</span>
        </div>
      )}
      <div className="actions">
        <button
          type="button"
          className={starFilter === undefined ? 'primary' : 'secondary'}
          onClick={() => selectStar(undefined)}
        >
          Tất cả
        </button>
        {[5, 4, 3, 2, 1].map((star) => (
          <button
            key={star}
            type="button"
            className={starFilter === star ? 'primary' : 'secondary'}
            onClick={() => selectStar(star)}
          >
            {star} sao{summary ? ` (${summary.thong_ke_sao[String(star)] ?? 0})` : ''}
          </button>
        ))}
      </div>
      {query.isPending ? (
        <p role="status">Đang tải đánh giá…</p>
      ) : query.isError ? (
        <Retry retry={() => query.refetch()} />
      ) : !rows.length ? (
        <p className="muted">Chưa có đánh giá nào phù hợp.</p>
      ) : (
        <>
          {rows.map((r) => (
            <div className="review" key={r.ma_danh_gia}>
              <div className="row">
                <b>{r.ten_nguoi_danh_gia}</b>
                <small className="muted">{new Date(r.ngay_tao).toLocaleDateString('vi-VN')}</small>
              </div>
              <Stars value={r.so_sao} />
              {r.thong_tin_bien_the && <small className="muted">{r.thong_tin_bien_the}</small>}
              {r.noi_dung_danh_gia && <p>{r.noi_dung_danh_gia}</p>}
            </div>
          ))}
          {meta && meta.last_page > 1 && (
            <div className="actions">
              <button
                type="button"
                className="secondary"
                disabled={meta.page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                Trang trước
              </button>
              <span className="muted">Trang {meta.page} / {meta.last_page}</span>
              <button
                type="button"
                className="secondary"
                disabled={meta.page >= meta.last_page}
                onClick={() => setPage((p) => Math.min(meta.last_page, p + 1))}
              >
                Trang sau
              </button>
            </div>
          )}
        </>
      )}
    </section>
  )
}

function Related({ slug }: { slug: string }) {
  const query = useProductApi<ProductData[]>(slug, '/related')
  return (
    <section className="details">
      <h2>Có thể bạn cũng thích</h2>
      {query.isPending ? (
        <p role="status">Đang tải sản phẩm liên quan…</p>
      ) : query.isError ? (
        <Retry retry={() => query.refetch()} />
      ) : !query.data.length ? (
        <p>Chưa có sản phẩm liên quan.</p>
      ) : (
        <div className="related">
          {query.data.map((item) => {
            const sku = selectSku(item.bien_the, new URLSearchParams())
            if (!sku) return null
            const photo = gallery(item, sku)[0]
            return (
              <Link key={item.ma_san_pham} className="list-item" to={'/san-pham/' + item.duong_dan_tinh}>
                {photo && <img className="bike-image" src={photo.duong_dan_anh} alt="" />}
                <span>
                  <strong>{item.ten_san_pham}</strong>
                  {formatPrice(sku.gia_ban)}
                </span>
              </Link>
            )
          })}
        </div>
      )}
    </section>
  )
}
