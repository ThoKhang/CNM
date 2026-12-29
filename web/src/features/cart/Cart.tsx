import { useRef, useState, type ReactNode } from 'react'
import { ArrowLeft, ArrowRight, Bike, CircleAlert, ShoppingBag, Trash2 } from 'lucide-react'
import { Link, useLocation, useNavigate } from 'react-router'
import { Modal } from '../../components/Modal'
import { Crumb, Empty, Quantity } from '../../components/UI'
import { loginRedirect } from '../auth/loginRedirect'
import { useAuth } from '../auth/useAuth'
import { formatPrice } from '../catalog/sample'
import { OrderCheckout } from '../orders/OrderCheckout'
import { CartApiError, cartApi, type CartAmount, type CartLine, type CartResponse } from './api'
import { useCart, useCartMutation } from './queries'
import './cart.css'

const money = (amount: CartAmount) => formatPrice(typeof amount === 'string' ? BigInt(amount) : amount)

function availability(line: CartLine) {
  if (!line.trang_thai_ban_san_pham) return 'Sản phẩm đã ngừng bán.'
  if (!line.trang_thai_ban_bien_the) return 'Cấu hình này đã ngừng bán.'
  if (!line.con_hang) return 'Sản phẩm đã hết hàng.'
  if (!line.du_ton_kho) return `Chỉ còn ${line.so_luong_ton} sản phẩm.`
  return null
}

const needsPrice = (line: CartLine) => line.gia_luc_xac_nhan !== line.gia_ban

function CartPhoto({ src }: { src: string | null }) {
  const [broken, setBroken] = useState(false)
  return (
    <div className="cart-photo" aria-hidden="true">
      {src && !broken ? <img src={src} alt="" loading="lazy" onError={() => setBroken(true)} /> : <Bike size={32} />}
    </div>
  )
}

function LineDetails({ line, unitPrice = line.gia_ban }: { line: CartLine; unitPrice?: number }) {
  const specs = [line.mau_sac, line.kich_thuoc_khung, line.kich_thuoc_banh]
    .filter((value) => value && value !== 'khong_ap_dung')
  return (
    <div className="cart-line-details">
      <h3>{line.ten_san_pham}</h3>
      <small>{[line.ma_sku, ...specs].join(' · ')}</small>
      <small>{money(unitPrice)} / sản phẩm</small>
    </div>
  )
}

function CartError({ error, retry, busy }: { error: Error; retry: () => void; busy: boolean }) {
  const location = useLocation()
  const status = error instanceof CartApiError ? error.status : undefined
  const title = status === 401 ? 'Bạn cần đăng nhập' : status === 403 ? 'Giỏ hàng dành cho khách hàng' : 'Chưa tải được giỏ hàng'
  return (
    <Empty>
      <CircleAlert size={32} />
      <h2>{title}</h2>
      <p role="alert">{error.message}</p>
      <div className="actions">
        {status === 401 && <Link className="primary" {...loginRedirect(location)}>Đăng nhập</Link>}
        <button className="secondary" disabled={busy} onClick={retry}>Thử lại</button>
      </div>
    </Empty>
  )
}

function CartSummary({ cart, children }: { cart: CartResponse['data']; children: ReactNode }) {
  const totals = cart.tong_hop
  return (
    <aside className="panel summary cart-summary" aria-labelledby="cart-summary-title">
      <h2 id="cart-summary-title">Tóm tắt đơn hàng</h2>
      <dl>
        <div><dt>Tổng giỏ hàng</dt><dd>{money(totals.tong_tien)}</dd></div>
        <div><dt>Số lượng đã chọn</dt><dd>{totals.so_luong_da_chon}</dd></div>
        <div><dt>Vận chuyển</dt><dd>Tính khi đặt hàng</dd></div>
        <div className="cart-summary-total"><dt>Tiền hàng đã chọn</dt><dd>{money(totals.tong_tien_da_chon)}</dd></div>
      </dl>
      {children}
    </aside>
  )
}

type Removal = { id: string; name: string } | 'all'

export function ApiCart() {
  const { isAuthenticated, isCheckingSession } = useAuth()
  const location = useLocation()
  const query = useCart()
  const mutation = useCartMutation()
  const running = useRef(false)
  const [removal, setRemoval] = useState<Removal | null>(null)
  const [notice, setNotice] = useState('')
  const navigate = useNavigate()
  const cart = isAuthenticated ? query.data?.data : undefined
  const busy = mutation.isPending

  function run(request: () => Promise<CartResponse>, onSuccess?: (response: CartResponse) => void) {
    if (running.current) return
    running.current = true
    setNotice('')
    mutation.mutate(request, {
      onSuccess,
      onSettled: () => { running.current = false },
    })
  }

  function confirmRemoval() {
    if (!removal) return
    const target = removal
    run(target === 'all' ? cartApi.clear : () => cartApi.remove(target.id), () => setRemoval(null))
  }

  function chooseAll(selected: boolean) {
    run(() => cartApi.selectAll(selected), (response) => {
      const skipped = response.van_de?.length ?? 0
      if (skipped) setNotice(`${skipped} dòng cần kiểm tra giá hoặc tồn kho trước khi chọn.`)
    })
  }

  function checkout() {
    run(cartApi.validate, (response) => {
      if (response.co_the_thanh_toan === true) navigate('/thanh-toan')
    })
  }

  const selected = cart?.tong_hop.so_dong_da_chon ?? 0
  const eligible = cart?.dong.filter((line) => !availability(line) && !needsPrice(line)) ?? []
  const allSelected = eligible.length ? eligible.every((line) => line.da_chon) : selected > 0
  const partlySelected = selected > 0 && !allSelected

  return (
    <main className="container page cart-page">
      <Crumb>Giỏ hàng</Crumb>
      <h1 className="display">Giỏ hàng{cart && !query.isError ? ` (${cart.tong_hop.so_dong})` : ''}</h1>
      {!isCheckingSession && !isAuthenticated ? (
        <Empty>
          <h2>Bạn cần đăng nhập để xem giỏ hàng</h2>
          <Link className="primary" {...loginRedirect(location)}>Đăng nhập</Link>
        </Empty>
      ) : query.isError ? <CartError error={query.error} retry={() => query.refetch()} busy={query.isFetching} />
        : !cart ? <p role="status" className="panel">Đang tải giỏ hàng…</p>
          : !cart.dong.length ? (
            <Empty>
              <ShoppingBag size={36} />
              <h2>Giỏ hàng đang trống</h2>
              <Link className="primary" to="/xe-dap">Khám phá xe đạp <ArrowRight size={18} /></Link>
            </Empty>
          ) : (
            <>
              {!removal && mutation.error && <p className="cart-banner danger" role="alert">{mutation.error.message}</p>}
              {notice && <p className="cart-banner" role="status">{notice}</p>}
              <div className="shopping-grid" aria-busy={busy}>
                <section className="panel cart-items" aria-label="Sản phẩm trong giỏ">
                  <div className="row cart-toolbar">
                    <label className="actions">
                      <input
                        type="checkbox"
                        checked={allSelected}
                        ref={(input) => { if (input) input.indeterminate = partlySelected }}
                        disabled={busy}
                        onChange={(event) => chooseAll(event.target.checked)}
                      />
                      Chọn tất cả ({cart.tong_hop.so_dong})
                    </label>
                    <div className="actions">
                      {partlySelected && <button className="link" disabled={busy} onClick={() => chooseAll(false)}>Bỏ chọn</button>}
                      <button className="danger cart-delete-all" disabled={busy} onClick={() => { mutation.reset(); setRemoval('all') }}>
                        <Trash2 size={17} /> Xóa tất cả
                      </button>
                    </div>
                  </div>
                  {cart.dong.map((line) => {
                    const id = line.ma_chi_tiet_gio_hang
                    const issue = availability(line)
                    const confirmPrice = needsPrice(line)
                    const canChangeQuantity = line.trang_thai_ban_san_pham && line.trang_thai_ban_bien_the && line.con_hang
                    return (
                      <article className="cart-line" key={id}>
                        <input
                          type="checkbox"
                          aria-label={`Chọn ${line.ten_san_pham} (${line.ma_sku})`}
                          checked={line.da_chon}
                          disabled={busy || (!line.da_chon && (!!issue || confirmPrice))}
                          onChange={(event) => {
                            const checked = event.target.checked
                            run(() => cartApi.select(id, checked))
                          }}
                        />
                        <CartPhoto key={line.duong_dan_anh} src={line.duong_dan_anh} />
                        <div className="cart-line-main">
                          <LineDetails line={line} />
                          <Quantity
                            qty={line.so_luong}
                            max={line.so_luong_ton}
                            disabled={busy || !canChangeQuantity}
                            set={(quantity) => run(() => cartApi.quantity(id, Math.min(quantity, line.so_luong_ton)))}
                          />
                          {issue && <p className="cart-warning"><CircleAlert size={16} />{issue}</p>}
                          {confirmPrice && (
                            <div className="cart-price-change">
                              <p className="cart-warning">
                                <CircleAlert size={16} />
                                {line.gia_luc_xac_nhan === null
                                  ? 'Bạn cần xác nhận giá hiện tại.'
                                  : `Giá đã đổi từ ${money(line.gia_luc_xac_nhan)} thành ${money(line.gia_ban)}.`}
                              </p>
                              <button className="link" disabled={busy || !!issue} onClick={() => run(() => cartApi.select(id, true, line.gia_ban))}>
                                Xác nhận giá và chọn mua
                              </button>
                            </div>
                          )}
                        </div>
                        <div className="cart-line-end">
                          <strong>{money(line.thanh_tien)}</strong>
                          <button className="icon-button" aria-label={`Xóa ${line.ten_san_pham} (${line.ma_sku})`} disabled={busy}
                            onClick={() => { mutation.reset(); setRemoval({ id, name: line.ten_san_pham }) }}>
                            <Trash2 size={19} />
                          </button>
                        </div>
                      </article>
                    )
                  })}
                </section>
                <CartSummary cart={cart}>
                  <button className="primary" disabled={!selected || busy} onClick={checkout}>
                    Tiến hành đặt hàng <ArrowRight size={18} />
                  </button>
                  {!selected && <small>Chọn sản phẩm bạn muốn mua để tiếp tục.</small>}
                </CartSummary>
              </div>
            </>
          )}
      {cart?.dong.length !== 0 && <Link className="back-link cart-back" to="/xe-dap"><ArrowLeft size={18} /> Tiếp tục mua sắm</Link>}
      {removal && (
        <Modal title={removal === 'all' ? 'Xóa toàn bộ giỏ hàng?' : `Xóa ${removal.name}?`} onClose={() => setRemoval(null)}>
          {mutation.error && <p className="danger" role="alert">{mutation.error.message}</p>}
          <div className="row">
            <button className="secondary" onClick={() => setRemoval(null)}>Hủy</button>
            <button className="primary" disabled={busy} onClick={confirmRemoval}>Xác nhận xóa</button>
          </div>
        </Modal>
      )}
    </main>
  )
}

export function CartCheckout() {
  const { user, isAuthenticated } = useAuth()
  const query = useCart()
  if (!isAuthenticated || !user?.ma_nguoi_dung) return null
  const cart = query.data?.data
  const lines = cart?.dong.filter((line) => line.da_chon) ?? []
  const ready = lines.length > 0 && lines.every((line) => !availability(line) && !needsPrice(line))
  return (
    <main className="container page cart-page">
      <Crumb><Link to="/gio-hang">Giỏ hàng</Link><span>/</span>Đặt hàng</Crumb>
      <h1 className="display">Đặt hàng</h1>
      <OrderCheckout
        selection={!query.isError && ready ? {
          nguon: 'gio_hang',
          dong: lines.map(({ ma_chi_tiet_gio_hang, so_luong }) => ({ ma_chi_tiet_gio_hang, so_luong })),
        } : null}
        back={{ to: '/gio-hang', label: 'Quay lại giỏ hàng' }}
      >
        {(quote) => {
          if (query.isError) return <CartError error={query.error} retry={() => query.refetch()} busy={query.isFetching} />
          if (!cart) return <p role="status" className="panel">Đang tải sản phẩm đã chọn…</p>
          if (!ready) return (
            <Empty>
              <p>Quay lại giỏ hàng để chọn sản phẩm và kiểm tra giá, tồn kho.</p>
              <Link className="primary" to="/gio-hang">Về giỏ hàng</Link>
            </Empty>
          )
          const quotedLines = new Map(quote?.dong.map((line) => [line.ma_chi_tiet_gio_hang, line] as const))
          return (
            <section className="panel cart-items" aria-label="Sản phẩm đã chọn">
              <h2>Sản phẩm đã chọn</h2>
              {lines.map((line) => {
                const priced = quotedLines.get(line.ma_chi_tiet_gio_hang)
                return (
                  <article className="cart-line cart-review-line" key={line.ma_chi_tiet_gio_hang}>
                    <CartPhoto key={line.duong_dan_anh} src={line.duong_dan_anh} />
                    <div className="cart-line-main">
                      <LineDetails line={line} unitPrice={priced?.don_gia_luc_mua} />
                      <small>Số lượng: {line.so_luong}</small>
                    </div>
                    <strong>{money(priced?.thanh_tien ?? line.thanh_tien)}</strong>
                  </article>
                )
              })}
            </section>
          )
        }}
      </OrderCheckout>
    </main>
  )
}
