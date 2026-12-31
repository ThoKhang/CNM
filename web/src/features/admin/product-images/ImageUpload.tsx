import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Upload, X } from 'lucide-react'
import { Modal } from '../../../components/Modal'
import { useDemo } from '../../../demo'
import { ApiError } from '../../../lib/http'
import type { ProductVariant } from '../products/types'
import { variantLabel } from './imageSupport'
import { imageQuery, uploadFilter, uploadImages } from './queries'
import { addImages } from './upload'

function Thumbnail({ file }: { file: File }) {
  const ref = useRef<HTMLImageElement>(null)
  useEffect(() => {
    const url = URL.createObjectURL(file)
    ref.current!.src = url
    return () => URL.revokeObjectURL(url)
  }, [file])
  return <img ref={ref} alt="" />
}

function uploadErrors(error: Error, files: File[]) {
  if (!(error instanceof ApiError) || !error.status) {
    return ['Không xác nhận được kết quả. Hãy kiểm tra danh sách ảnh trước khi tải lại để tránh tạo ảnh trùng.']
  }
  if (error.status === 413) return ['Yêu cầu quá lớn. Hãy chọn ít ảnh hơn (tối đa 52 MiB gồm cả dữ liệu multipart).']
  if (error.status === 404) return ['Không tìm thấy sản phẩm. Hãy kiểm tra lại danh sách sản phẩm.']
  if (error.status !== 422) return [error.message]
  const details = Object.entries(error.errors).flatMap(([field, messages]) => {
    const index = /^hinh_anh\.(\d+)$/.exec(field)?.[1]
    const file = index && files[Number(index)]
    return messages.map(message => file ? 'Ảnh ' + (Number(index) + 1) + ' (' + file.name + ') · ' + message : message)
  })
  return details.length ? details : [error.message]
}

type Props = {
  productId: string
  name: string
  variants: Map<string, ProductVariant>
  initialSku?: string
  close: () => void
  saved: (sku: string, page: number) => void
}

export function ImageUpload({ productId, name, variants, initialSku, close, saved }: Props) {
  const [sku, setSku] = useState(initialSku ?? '')
  const [files, setFiles] = useState<File[]>([])
  const [errors, setErrors] = useState<string[]>([])
  const [checking, setChecking] = useState(false)
  const [percent, setPercent] = useState<number>()
  const input = useRef<HTMLInputElement>(null)
  const lock = useRef(false)
  const client = useQueryClient()
  const upload = useMutation(uploadImages(client, productId))
  const { notify } = useDemo()
  const busy = checking || upload.isPending

  async function choose(added: File[]) {
    if (lock.current || !added.length) return
    lock.current = true
    setChecking(true)
    setErrors([])
    try {
      const result = await addImages(files, added)
      setFiles(result.files)
      setErrors(result.errors)
    } finally {
      setChecking(false)
      lock.current = false
    }
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    if (lock.current || !files.length) return
    if (sku && !variants.has(sku)) return setErrors(['Hãy chọn lại biến thể thuộc sản phẩm này.'])
    lock.current = true
    setErrors([])
    setPercent(undefined)
    upload.mutate({ files, sku, progress: setPercent }, {
      onError: error => {
        lock.current = false
        setErrors(uploadErrors(error, files))
      },
      onSuccess: images => {
        const query = imageQuery(productId, 1, uploadFilter(sku))
        const page = client.getQueryData(query.queryKey)?.meta.last_page ?? 1
        notify('Đã tải lên ' + images.length + ' ảnh cho ' + name + '.')
        saved(sku, Math.max(1, page))
      },
    })
  }

  return <Modal title="Thêm hình ảnh" className="image-upload" busy={busy} onClose={close}>
    <form className="stack" onSubmit={submit} aria-busy={busy}>
      <strong>{name} · #{productId}</strong>
      <label className="field">Tải tất cả ảnh vào
        <select disabled={busy} value={sku} onChange={event => {
          setSku(event.target.value)
          setErrors([])
        }}>
          <option value="">Ảnh chung</option>
          {Array.from(variants.values(), item =>
            <option value={item.ma_bien_the} key={item.ma_bien_the}>{variantLabel(item)}</option>)}
        </select>
      </label>
      <input ref={input} hidden type="file" multiple accept=".jpg,.jpeg,.png,.webp" disabled={busy}
        onChange={event => {
          void choose(Array.from(event.target.files ?? []))
          event.target.value = ''
        }} />
      <div className="upload-drop" onDragOver={event => event.preventDefault()} onDrop={event => {
        event.preventDefault()
        void choose(Array.from(event.dataTransfer.files))
      }}>
        <Upload size={24} />
        <strong>Kéo thả ảnh vào đây</strong>
        <small>JPG, JPEG, PNG, WebP · Tối đa 5 MiB và 12 triệu điểm ảnh mỗi tệp</small>
        <button type="button" className="secondary" disabled={busy} onClick={() => input.current?.click()}>Duyệt tệp</button>
      </div>
      <strong>Đã chọn {files.length}/10 ảnh</strong>
      {files.length > 0 && <div className="upload-list">
        {files.map((file, index) => <div key={index} className="upload-file">
          <Thumbnail file={file} />
          <div>{index + 1}. {file.name}
            <small>{Math.ceil(file.size / 1024).toLocaleString('vi-VN')} KiB · Đã kiểm tra trên máy</small>
          </div>
          <button className="icon-button" type="button" aria-label={'Loại bỏ ' + file.name} disabled={busy}
            onClick={() => {
              setFiles(files.filter(item => item !== file))
              setErrors([])
            }}><X size={18} /></button>
        </div>)}
      </div>}
      {errors.length > 0 && <div role="alert" className="notice warn">
        {errors.map((message, i) => <div key={i}>{message}</div>)}
      </div>}
      {checking && <span role="status">Đang kiểm tra ảnh…</span>}
      {upload.isPending && <div role="status">
        {percent === 100 ? 'Đã gửi tệp. Đang chờ kết quả…' : 'Đang tải ảnh lên…'}
        {percent !== undefined && <progress max={100} value={percent} aria-label="Tiến độ tải ảnh" />}
      </div>}
      <div className="actions">
        <button type="button" className="secondary" disabled={busy} onClick={close}>Hủy</button>
        <button className="primary" disabled={busy || !files.length}>Tải ảnh lên</button>
      </div>
    </form>
  </Modal>
}
