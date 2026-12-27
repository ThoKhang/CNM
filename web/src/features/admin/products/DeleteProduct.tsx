import { useRef } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Modal } from '../../../components/Modal'
import { useDemo } from '../../../demo'
import { ApiError } from '../../../lib/http'
import { formatPrice } from '../../catalog/sample'
import { productMessage } from './productSupport'
import { productKeys, productMutations } from './queries'
import type { Product } from './types'

export function DeleteProduct({ item, close }: { item: Product; close: () => void }) {
  const client = useQueryClient()
  const { notify } = useDemo()
  const mutations = productMutations(client)
  const remove = useMutation({ ...mutations.remove, networkMode: 'always' })
  const stop = useMutation({ ...mutations.update, networkMode: 'always' })
  const locked = useRef(false)
  const busy = remove.isPending || stop.isPending
  const conflict = remove.error instanceof ApiError && remove.error.status === 409
  const error = conflict ? stop.error : remove.error
  const missing = error instanceof ApiError && error.status === 404

  function confirm() {
    if (locked.current || missing) return
    locked.current = true
    const id = item.ma_san_pham
    function finish() {
      notify((conflict ? 'Đã ngừng bán ' : 'Đã xóa ') + item.ten_san_pham + '.')
      close()
    }
    const callbacks = { onSuccess: finish, onError: () => { locked.current = false } }
    if (conflict) stop.mutate({ id, body: { trang_thai_ban: false } }, callbacks)
    else remove.mutate(id, callbacks)
  }

  function cancel() {
    if (busy) return
    if (missing) void client.invalidateQueries({ queryKey: productKeys.lists })
    close()
  }

  return (
    <Modal title={conflict ? 'Không thể xóa sản phẩm' : 'Xóa sản phẩm?'} onClose={cancel}>
      <div className="stack product-delete">
        <div>
          <strong>{item.ten_san_pham} · #{item.ma_san_pham}</strong>
          <p>{item.thuong_hieu.ten_thuong_hieu} · {formatPrice(item.gia_co_ban)} · {item.so_bien_the} biến thể</p>
        </div>
        {conflict ? <p className="notice warn" role="alert">
          Sản phẩm có SKU, ảnh hoặc dữ liệu liên quan nên không thể xóa.{' '}
          {item.trang_thai_ban ? 'Bạn có muốn ngừng bán sản phẩm này?' : 'Sản phẩm đã ngừng bán.'}
        </p> : <p>Thao tác xóa không thể hoàn tác.</p>}
        {error && <p className="notice warn" role="alert">{productMessage(error)}</p>}
        <div className="actions">
          <button className="secondary" disabled={busy} onClick={cancel}>Hủy</button>
          {!missing && (!conflict || item.trang_thai_ban) &&
            <button className="primary" disabled={busy} onClick={confirm}>
              {busy ? 'Đang xử lý…' : conflict ? 'Xác nhận ngừng bán' : 'Xác nhận xóa'}
            </button>}
        </div>
      </div>
    </Modal>
  )
}
