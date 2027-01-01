import { HistoryLink } from './HistoryLink'
import { movementTime } from './history'
import { useRef, useState, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Modal } from '../../../components/Modal'
import { ApiError } from '../../../lib/http'
import { productQueries } from '../products/queries'
import { InventoryProduct } from './InventoryTable'
import { prepareMovement, type Direction, type Movement, type MovementType } from './movement'
import { recentMovements, recordMovement, uncertainMovement } from './queries'
import type { InventoryItem } from './types'

export type MovementTarget = { item: InventoryItem; type: MovementType }

function Review({ item, uncertain, resume }: {
  item: InventoryItem
  uncertain: boolean
  resume: (stock: number) => void
}) {
  const current = useQuery({
    ...productQueries.variant(item.ma_san_pham, item.ma_bien_the),
    refetchOnMount: 'always', refetchOnWindowFocus: false,
  })
  const history = useQuery({ ...recentMovements(item.ma_bien_the), enabled: uncertain, refetchOnMount: 'always' })
  const row = current.data
  const valid = row && row.ma_bien_the === item.ma_bien_the && row.ma_san_pham === item.ma_san_pham &&
    row.ma_sku === item.ma_sku && Number.isInteger(row.so_luong_ton)
  return <section className="movement-review stack">
    <strong role="alert">{uncertain ?
      'Chưa xác định được kết quả. Đừng gửi lại trước khi đối chiếu lịch sử kho.' :
      'Tồn kho hiện tại không cho phép thao tác. Hãy kiểm tra lại trước khi xác nhận.'}</strong>
    {current.isPaused || current.isFetching ? <p>Đang kiểm tra tồn kho…</p> :
      current.error || !valid ? <p>Không đọc được tồn mới nhất của SKU này.</p> :
        <p>Tồn mới nhất: <strong>{row.so_luong_ton}</strong></p>}
    {uncertain && <>
      <HistoryLink item={item} />
      <strong>Biến động gần nhất của {item.ma_sku}</strong>
      {history.isPaused || history.isFetching ? <p>Đang đọc lịch sử…</p> : history.error ?
        <p>Không đọc được lịch sử. Hãy kiểm tra kết nối và thử lại.</p> :
        !history.data?.data.length ? <p>Chưa thấy biến động.</p> :
          history.data.data.map(entry => <div key={entry.ma_lich_su_ton_kho}>
            <strong>#{entry.ma_lich_su_ton_kho} · {entry.so_luong_truoc} → {entry.so_luong_sau}</strong>
            <div>{movementTime(entry.ngay_tao)} · {entry.ten_nguoi_thuc_hien ?? '—'}</div>
            {entry.ghi_chu}
          </div>)}
      <small>Biến động cùng số lượng có thể thuộc giao dịch khác.</small>
    </>}
    {!uncertain && valid && !current.error && !current.isFetching && !current.isPaused ?
      <button type="button" className="secondary" onClick={() => resume(row.so_luong_ton)}>Kiểm tra lại số lượng</button> :
      <button type="button" className="secondary" disabled={current.isFetching || history.isFetching} onClick={() => {
        void current.refetch()
        if (uncertain) void history.refetch()
      }}>Đọc lại dữ liệu</button>}
  </section>
}

export function MovementModal({ item, type, close, saved }: MovementTarget & {
  close: () => void
  saved: (receipt: Movement) => void
}) {
  const [stock, setStock] = useState(item.so_luong_ton)
  const [quantity, setQuantity] = useState('')
  const [note, setNote] = useState('')
  const [direction, setDirection] = useState<Direction>('increase')
  const [submitted, setSubmitted] = useState(false)
  const lock = useRef(false)
  const client = useQueryClient()
  const mutation = useMutation(recordMovement(client, item))
  const busy = mutation.isPending
  const error = mutation.error
  const status = error instanceof ApiError ? error.status : undefined
  const fields = error instanceof ApiError && status === 422 ? error.errors : {}
  const uncertain = !!error && uncertainMovement(error)
  const review = uncertain || status === 409
  const blocked = review || status === 404 || status === 403 || status === 401 || status === 419
  const adding = type === 'nhap_hang'
  const { errors, body, delta, after } = prepareMovement(type, direction, quantity, note, stock)
  const quantityError = fields.so_luong_thay_doi?.join(' ') || ((submitted || quantity) && errors.so_luong_thay_doi)
  const noteError = fields.ghi_chu?.join(' ') || ((submitted || note) && errors.ghi_chu)
  const title = adding ? 'Nhập hàng' : 'Điều chỉnh tồn'

  function change() {
    if (error && !blocked) mutation.reset()
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    if (lock.current || busy || blocked) return
    setSubmitted(true)
    if (!body) return
    lock.current = true
    mutation.mutate(body, {
      onSuccess: saved,
      onError: () => { lock.current = false },
    })
  }

  return <Modal title={title} className="movement-modal" busy={busy} onClose={() => { if (!lock.current) close() }}>
    <form className="stack" onSubmit={submit} aria-busy={busy}>
      <InventoryProduct item={item} details />
      {!adding && <label className="field">Hướng điều chỉnh
        <select value={direction} disabled={busy || blocked} onChange={e => {
          change()
          setDirection(e.target.value === 'decrease' ? 'decrease' : 'increase')
        }}>
          <option value="increase">Điều chỉnh tăng</option>
          <option value="decrease">Điều chỉnh giảm</option>
        </select>
      </label>}
      {fields.loai_bien_dong && <span role="alert" className="danger">{fields.loai_bien_dong.join(' ')}</span>}
      <div className="field">
        <label htmlFor="movement-quantity">{adding ? 'Số lượng nhập' : 'Số lượng điều chỉnh'}</label>
        <input id="movement-quantity" inputMode="numeric" autoComplete="off" aria-required="true"
          aria-invalid={!!quantityError} aria-describedby={quantityError ? 'quantity-error' : undefined}
          disabled={busy || blocked} value={quantity} onChange={e => { change(); setQuantity(e.target.value) }} />
        {quantityError && <small id="quantity-error" role="alert" className="danger">{quantityError}</small>}
      </div>
      {!review && <div className="movement-preview" aria-live="polite">
        <div>Tồn hiện tại<strong>{stock}</strong></div>
        <div>Thay đổi<strong>{errors.so_luong_thay_doi ? '—' : (delta > 0 ? '+' : '') + delta}</strong></div>
        <div>Tồn dự kiến<strong>{errors.so_luong_thay_doi ? '—' : after}</strong></div>
      </div>}
      <div className="field">
        <label htmlFor="movement-note">{adding ? 'Lý do nhập' : 'Lý do điều chỉnh'}</label>
        <textarea id="movement-note" rows={3} aria-required="true" value={note} disabled={busy || blocked}
          aria-invalid={!!noteError} aria-describedby={noteError ? 'note-error' : undefined}
          onChange={e => { change(); setNote(e.target.value) }} />
        {noteError && <small id="note-error" role="alert" className="danger">{noteError}</small>}
      </div>
      {review && <Review item={item} uncertain={uncertain} resume={value => {
        setStock(value)
        mutation.reset()
      }} />}
      {error && !review && !fields.ghi_chu && !fields.so_luong_thay_doi && !fields.loai_bien_dong && <p className="notice warn" role="alert">
        {status === 404 ? 'SKU không còn tồn tại. Hãy kiểm tra lại danh sách.' : error.message}
      </p>}
      {busy && <small role="status">Đang xử lý. Vui lòng chờ và không tải lại trang.</small>}
      <div className="actions">
        <button type="button" className="secondary" disabled={busy} onClick={close}>{blocked ? 'Đóng cửa sổ' : 'Hủy'}</button>
        {!blocked && <button className="primary" disabled={busy || (submitted && !body)}>
          {busy ? 'Đang xử lý…' : adding ? 'Xác nhận nhập hàng' : 'Xác nhận điều chỉnh'}
        </button>}
      </div>
    </form>
  </Modal>
}
