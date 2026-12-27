import { useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { isAxiosError } from 'axios'
import { Expand, ShoppingBag, Zap } from 'lucide-react'
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router'
import { Modal } from '../../components/Modal'
import { Crumb, Quantity, Stars, Status } from '../../components/UI'
import { useDemo } from '../../demo'
import { http } from '../../lib/http'
import { CartApiError, cartApi, isDemoCart } from '../cart/api'
import { useCartMutation } from '../cart/queries'
import { Favorite } from './ShopPanels'
import { formatPrice, setQuantity, variants } from './sample'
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
      const response = await http.get<{ data: T }>('/api/v1/products/' + encodeURIComponent(slug) + suffix, {
        signal,
      })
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
  const [params] = useSearchParams()
  // Preserve links from the original catalog and chatbot.
  if (slug === 'di-hoc-01') return <Navigate replace to={'/san-pham/xe-mau-di-hoc-01?' + params} />
  return <ProductPage slug={slug} />
}

function ProductPage({ slug }: { slug: string }) {
  const query = useProductApi<ProductData>(slug)
  const [params, setParams] = useSearchParams()
  if (query.isPending)
    return (
      <main className="container page" role="status">
        Đang tải sản phẩm…
      </main>
    )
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
                          {value}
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

function Gallery({ photos, name, zoom }: { photos: Photo[]; name: string; zoom: boolean }) {
  const [selected, select] = useState('')
  const [open, setOpen] = useState(zoom)
  const photo = photos.find((item) => item.ma_hinh_anh === selected) ?? photos[0]
  if (!photo) return <p className="muted">Chưa có ảnh sản phẩm.</p>
  return (
    <div>
      <button className="photo main-image" aria-label="Phóng to ảnh" onClick={() => setOpen(true)}>
        <img className="bike-image" src={photo.duong_dan_anh} alt={name} />
        <Expand size={22} />
      </button>
      <div className="actions thumb">
        {photos.map((item, index) => (
          <button
            key={item.ma_hinh_anh}
            aria-label={'Xem ảnh ' + (index + 1)}
            aria-pressed={photo === item}
            onClick={() => select(item.ma_hinh_anh)}
          >
            <img className="bike-image" src={item.duong_dan_anh} alt="" />
          </button>
        ))}
      </div>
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
      <button className="primary" disabled={!line || busy} onClick={add}>
        <ShoppingBag size={18} /> {busy ? 'Đang thêm vào giỏ…' : 'Thêm vào giỏ'}
      </button>
      {mutation.error && (
        <p role="alert" className="danger">
          {mutation.error.message}
          {mutation.error instanceof CartApiError && mutation.error.status === 401 && (
            <> <Link className="link" to="/dang-nhap">Đăng nhập</Link></>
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
  const { reviews } = useDemo()
  const rows = reviews.filter((r) => product.bien_the.some((v) => v.ma_sku === r.sku))
  return (
    <section id="danh-gia" className="details">
      <h2>Đánh giá</h2>
      <p>Chưa kết nối đánh giá từ cửa hàng.</p>
      {rows.map((r) => (
        <div className="review" key={r.id}>
          <b>Nhận xét thử</b>
          <Stars value={r.stars} />
          <p>{r.text}</p>
        </div>
      ))}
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
