import { useState } from 'react'
import { Plus } from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import { Link, useSearchParams } from 'react-router'
import { Status } from '../../../components/UI'
import { Heading } from '../Layout'
import { validId } from '../products/form'
import { Loading, PickProduct } from '../products/ProductPicker'
import { ProductError } from '../products/productUI'
import { productQueries } from '../products/queries'
import { DeleteImage } from './DeleteImage'
import { ImageEditor, type EditTarget } from './ImageEditor'
import { ImageGallery } from './ImageGallery'
import { ImageUpload } from './ImageUpload'
import { imageVariantsQuery, type ProductImage } from './queries'
import { variantLabel, type ImageFilter } from './imageSupport'
import './product-images.css'

const path = '/admin/hinh-anh'

function Library({ id, page }: { id: string; page: number }) {
  const [params, setParams] = useSearchParams()
  const [deleting, setDeleting] = useState<{ image: ProductImage; scope: string }>()
  const [target, setTarget] = useState<EditTarget>()
  const [adding, setAdding] = useState(false)
  const product = useQuery(productQueries.detail(id))
  const variants = useQuery({ ...imageVariantsQuery(id), enabled: product.data?.ma_san_pham === id })
  if (product.error) return <ProductError error={product.error} retry={() => product.refetch()} />
  if (!product.data) return <Loading offline={product.isPaused} />
  if (product.data.ma_san_pham !== id) return <p role="alert">Mã sản phẩm không khớp.</p>
  const scope = params.get('pham_vi')
  const sku = params.get('ma_bien_the')
  const filter: ImageFilter = scope === 'chung' || scope === 'sku'
    ? { pham_vi: scope } : sku && variants.data?.has(sku) ? { ma_bien_the: sku } : {}

  function change(value: string) {
    if (value === 'chung' || value === 'sku') setParams({ xe: id, pham_vi: value })
    else if (value) setParams({ xe: id, ma_bien_the: value })
    else setParams({ xe: id })
  }

  return <div className="stack product-images">
    <section className="panel row">
      <div>
        <small>Sản phẩm #{id}</small>
        <h2>{product.data.ten_san_pham}</h2>
        <Status>{product.data.trang_thai_ban ? 'Đang bán' : 'Ngừng bán'}</Status>
      </div>
      {variants.data && <label className="field">Phạm vi ảnh
        <select value={filter.ma_bien_the ?? filter.pham_vi ?? ''} onChange={event => change(event.target.value)}>
          <option value="">Tất cả hình ảnh</option>
          <option value="chung">Ảnh chung</option>
          <option value="sku">Ảnh theo biến thể</option>
          <optgroup label="Theo mã SKU">
            {Array.from(variants.data.values(), item =>
              <option key={item.ma_bien_the} value={item.ma_bien_the}>{variantLabel(item)}</option>)}
          </optgroup>
        </select>
      </label>}
      {variants.data && !variants.error && <button className="primary" onClick={() => setAdding(true)}>
        <Plus size={18} /> Thêm hình ảnh
      </button>}
    </section>
    {deleting && <DeleteImage {...deleting} name={product.data.ten_san_pham} close={() => setDeleting(undefined)} />}
    {target && variants.data && <ImageEditor key={target.id} productId={id} name={product.data.ten_san_pham}
      target={target} variants={variants.data} close={() => setTarget(undefined)} />}
    {adding && variants.data && <ImageUpload productId={id} name={product.data.ten_san_pham}
      variants={variants.data} initialSku={filter.ma_bien_the} close={() => setAdding(false)}
      saved={(value, last) => {
        setAdding(false)
        const query = new URLSearchParams({ xe: id })
        if (value) query.set('ma_bien_the', value)
        else query.set('pham_vi', 'chung')
        if (last > 1) query.set('page', String(last))
        setParams(query)
      }} />}
    {variants.error ? <ProductError error={variants.error} retry={() => variants.refetch()} /> :
      !variants.data ? <Loading offline={variants.isPaused} /> :
        sku !== null && !scope && !variants.data.has(sku) ?
          <p role="alert">Biến thể không thuộc sản phẩm này. <Link className="link" to={path + '?xe=' + id}>Xem tất cả ảnh</Link></p> :
          <ImageGallery key={params.toString()} productId={id} name={product.data.ten_san_pham}
            remove={setDeleting} edit={setTarget} page={page} variants={variants.data} filter={filter} />}
  </div>
}

export function ProductImages() {
  const [params] = useSearchParams()
  const raw = params.get('xe')
  const id = validId(raw)
  const n = Number(params.get('page'))
  const page = Number.isInteger(n) && n > 0 && n <= 2147483647 ? n : 1
  return <>
    <Heading action={id && <Link className="secondary" to={path}>Đổi sản phẩm</Link>}>Hình ảnh sản phẩm</Heading>
    {id ? <Library key={id} id={id} page={page} /> :
      <PickProduct path={path} title="Chọn sản phẩm để xem hình ảnh" legacy={raw} page={page} />}
  </>
}
