import { useRef, useState, type FormEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, useLocation, useNavigate, useParams } from 'react-router'
import { ArrowLeft, Check, Plus, Trash2 } from 'lucide-react'
import { Field } from '../../../components/UI'
import { useDemo } from '../../../demo'
import { ApiError } from '../../../lib/http'
import { Heading } from '../Layout'
import { draftOf, prepareProduct, slugify, validId, type Errors, type Spec } from './form'
import { productKeys, productMutations, productQueries } from './queries'
import type { ProductDetail } from './types'
import { ProductError } from './productUI'
import { productMessage, productOptions } from './productSupport'

const path = '/admin/san-pham'

export function ProductEditor() {
  const { id } = useParams()
  const { search } = useLocation()
  const valid = !!validId(id ?? null)
  const detail = useQuery({ ...productQueries.detail(id ?? ''), enabled: valid })
  return (
    <>
      <Heading action={valid && detail.data?.ma_san_pham === id && !detail.error &&
        <Link className="secondary" to={'/admin/bien-the?xe=' + id}>Xem biến thể</Link>}>
        {id ? 'Chỉnh sửa sản phẩm' : 'Thêm sản phẩm'}
      </Heading>
      <Link className="actions link" to={path + search}><ArrowLeft size={16} /> Danh sách sản phẩm</Link>
      {id && !valid ? <p role="alert">Mã sản phẩm không hợp lệ.</p> :
        id && (!detail.data || !detail.isFetchedAfterMount) ? detail.error
          ? <ProductError error={detail.error} retry={() => detail.refetch()} />
          : <p role="status">{detail.isPaused ? 'Đang ngoại tuyến.' : 'Đang tải sản phẩm…'}</p>
        : <ProductForm key={id ?? 'new'} item={detail.data} refreshError={detail.error} />}
    </>
  )
}

function ProductForm({ item, refreshError }: { item?: ProductDetail; refreshError: Error | null }) {
  // So sánh với bản đã mở, kể cả khi chuyển tab làm query tải lại giữa lúc nhập.
  const [original] = useState(item)
  const [draft, setDraft] = useState(() => draftOf(original))
  const [manualSlug, setManualSlug] = useState(!!original)
  const nextId = useRef(draft.specs.length)
  const [errors, setErrors] = useState<Errors>({})
  const [message, setMessage] = useState('')
  const { notify } = useDemo()
  const { search } = useLocation()
  const navigate = useNavigate()
  const client = useQueryClient()
  const mutations = productMutations(client)
  const create = useMutation({ ...mutations.create, networkMode: 'always' })
  const update = useMutation({ ...mutations.update, networkMode: 'always' })
  const busy = create.isPending || update.isPending
  const locked = useRef(false)
  const missing = [refreshError, update.error].some(error => error instanceof ApiError && error.status === 404)
  const choices = useQuery(productQueries.list({ page: 1, per_page: 50, sort: 'moi_nhat' }))
  const { categories, brands } = productOptions(client, choices.data, item)

  function change(values: Partial<typeof draft>) {
    setDraft({ ...draft, ...values })
    setMessage('')
    const remaining = { ...errors }
    for (const key of Object.keys(values) as (keyof typeof draft)[]) {
      delete remaining[key === 'specs' ? 'thong_so_ky_thuat' : key]
    }
    setErrors(remaining)
  }

  function editSpec(id: number, values: Partial<Spec>) {
    change({ specs: draft.specs.map(row => row.id === id ? { ...row, ...values } : row) })
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (locked.current || missing) return
    const { body, patch, errors } = prepareProduct(draft, original)
    setErrors(errors)
    if (Object.keys(errors).length) return setMessage('Vui lòng kiểm tra các trường được đánh dấu.')
    if (original && !Object.keys(patch).length) return setMessage('Chưa có thay đổi để lưu.')
    setMessage('')
    locked.current = true
    try {
      const result = original
        ? await update.mutateAsync({ id: original.ma_san_pham, body: patch })
        : await create.mutateAsync(body)
      notify((original ? 'Đã cập nhật ' : 'Đã tạo ') + result.ten_san_pham + '.')
      navigate(path + search, { replace: true })
    } catch (error) {
      locked.current = false
      if (error instanceof ApiError && error.status === 422) {
        setErrors(Object.fromEntries(Object.entries(error.errors).map(([key, messages]) => [key, messages[0]])))
      }
      if (error instanceof ApiError && error.status === 404) {
        void client.invalidateQueries({ queryKey: productKeys.lists })
      }
      setMessage(productMessage(error))
    }
  }

  function feedback(key: keyof Errors) {
    return errors[key] && <span className="product-warning" role="alert">{errors[key]}</span>
  }

  function reference(key: 'ma_danh_muc' | 'ma_thuong_hieu', title: string, options: Map<string, string>) {
    return (
      <Field title={title + ' *'}>
        <input required name={key} list={key} inputMode="numeric" placeholder="Chọn hoặc nhập mã"
          value={draft[key]} onChange={e => change({ [key]: e.target.value })} />
        <datalist id={key}>
          {[...options].map(([id, name]) => <option key={id} value={id}>{name}</option>)}
        </datalist>
        {options.has(draft[key]) && <span className="muted">{options.get(draft[key])}</span>}
        {feedback(key)}
      </Field>
    )
  }

  return (
    <form className="product-form" noValidate onSubmit={save}>
      <fieldset className="admin-split" disabled={busy}>
        <div className="stack">
          <section className="panel stack">
            <h3>Thông tin chung</h3>
            <Field title="Tên sản phẩm *">
              <input required name="ten_san_pham" value={draft.ten_san_pham} onChange={e => {
                const name = e.target.value
                change(manualSlug ? { ten_san_pham: name } : { ten_san_pham: name, duong_dan_tinh: slugify(name) })
              }} />
              {feedback('ten_san_pham')}
            </Field>
            <Field title="Đường dẫn tĩnh *">
              <input required name="duong_dan_tinh" value={draft.duong_dan_tinh} placeholder="xe-dap-duong-pho"
                onChange={e => { setManualSlug(true); change({ duong_dan_tinh: e.target.value }) }} />
              {feedback('duong_dan_tinh')}
            </Field>
            <Field title="Mô tả chi tiết">
              <textarea rows={5} name="mo_ta_chi_tiet" value={draft.mo_ta_chi_tiet}
                onChange={e => change({ mo_ta_chi_tiet: e.target.value })} />
              {feedback('mo_ta_chi_tiet')}
            </Field>
          </section>
          <section className="panel stack">
            <h3>Thông số kỹ thuật</h3>
            {draft.specs.map((row, index) => (
              <div className="spec-row" key={row.id}>
                <input aria-label={'Tên thông số ' + (index + 1)} placeholder="Tên thông số" value={row.name}
                  onChange={e => editSpec(row.id, { name: e.target.value })} />
                <textarea rows={1} aria-label={'Giá trị ' + (index + 1)} placeholder="Giá trị" value={row.value}
                  onChange={e => editSpec(row.id, { value: e.target.value })} />
                <button type="button" className="icon-button" aria-label={'Xóa thông số ' + (index + 1)}
                  onClick={() => change({ specs: draft.specs.filter(s => s.id !== row.id) })}><Trash2 size={17} /></button>
                {row.json && <small className="muted">Giá trị có cấu trúc, dùng định dạng JSON.</small>}
              </div>
            ))}
            {feedback('thong_so_ky_thuat')}
            <button type="button" className="secondary" onClick={() => change({
              specs: [...draft.specs, { id: nextId.current++, name: '', value: '', json: false }],
            })}><Plus size={16} /> Thêm thông số</button>
          </section>
        </div>
        <div className="stack">
          <section className="panel stack">
            <h3>Phân loại</h3>
            {reference('ma_danh_muc', 'Danh mục', categories)}
            {reference('ma_thuong_hieu', 'Thương hiệu', brands)}
            <small className="muted">{choices.isError ? 'Không tải được gợi ý. Bạn có thể nhập mã trực tiếp.'
              : 'Gợi ý từ các sản phẩm đã tải. Bạn có thể nhập mã khác.'}</small>
          </section>
          <section className="panel stack">
            <h3>Giá và hiển thị</h3>
            <Field title="Giá cơ bản (VND) *">
              <input required inputMode="numeric" name="gia_co_ban" value={draft.gia_co_ban}
                onChange={e => change({ gia_co_ban: e.target.value })} />
              {feedback('gia_co_ban')}
            </Field>
            {(['trang_thai_ban', 'noi_bat'] as const).map(key => (
              <div key={key}>
                <label className="actions">
                  <input type="checkbox" name={key} checked={draft[key]} onChange={e => change({ [key]: e.target.checked })} />
                  {key === 'noi_bat' ? 'Sản phẩm nổi bật' : 'Đang bán'}
                </label>
                {feedback(key)}
              </div>
            ))}
            {refreshError && <p className="notice warn" role="alert">{productMessage(refreshError)}</p>}
            {message && <p className="notice warn" role="alert">{message}</p>}
            <button className="primary" disabled={missing} type="submit">
              <Check size={17} /> {busy ? 'Đang lưu…' : original ? 'Lưu thay đổi' : 'Thêm sản phẩm'}
            </button>
          </section>
        </div>
      </fieldset>
    </form>
  )
}
