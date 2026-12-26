import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { isAxiosError } from 'axios'
import { Plus } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Modal } from '../../components/Modal'
import { Empty, Field, Status } from '../../components/UI'
import { http } from '../../lib/http'
import { Heading } from './Layout'

type Parent = { ma_danh_muc: string; ma_danh_muc_cha: string | null; ten_danh_muc: string }
type TaxonomyRow = Partial<Parent> & {
  ma_thuong_hieu?: string
  ten_thuong_hieu?: string
  duong_dan_tinh: string
  trang_thai_hien_thi: boolean
  products_count: number
  children_count?: number
  mo_ta?: string | null
  quoc_gia?: string | null
  logo_url?: string | null
}
type Listing = {
  data: TaxonomyRow[]
  meta: { page: number; last_page: number; danh_muc_cha?: Parent[] }
}

function rowId(row: TaxonomyRow) {
  return row.ma_danh_muc ?? row.ma_thuong_hieu ?? ''
}

function rowName(row?: TaxonomyRow) {
  return row?.ten_danh_muc ?? row?.ten_thuong_hieu ?? ''
}

function apiError(error: unknown) {
  if (isAxiosError(error)) {
    const status = error.response?.status
    if (status === 401 || status === 419) return 'Phiên quản trị chưa sẵn sàng hoặc đã hết hạn. Vui lòng đăng nhập lại.'
    const messages = error.response?.data?.errors as Record<string, string[]> | undefined
    return Object.values(messages ?? {}).flat()[0] ?? error.response?.data?.message ?? 'Không kết nối được API.'
  }
  return error instanceof Error ? error.message : 'Không thực hiện được thao tác.'
}

function slug(name: string) {
  return name.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replaceAll('đ', 'd')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
}

export function Taxonomy({ brand = false }: { brand?: boolean }) {
  const kind = brand ? 'brands' : 'categories'
  const base = '/api/v1/admin/' + kind
  const word = brand ? 'thương hiệu' : 'danh mục'
  const client = useQueryClient()
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [selected, setSelected] = useState<string | null>(null)
  const [confirm, setConfirm] = useState(false)
  const [notice, setNotice] = useState('')
  const list = useQuery({
    queryKey: ['admin-taxonomy', kind, search, page],
    queryFn: async ({ signal }) => (await http.get<Listing>(base, {
      params: { ...(search ? { q: search } : {}), page, per_page: 8 }, signal,
    })).data,
    retry: false,
  })
  const detail = useQuery({
    queryKey: ['admin-taxonomy-detail', kind, selected],
    queryFn: async ({ signal }) => (await http.get<{ data: TaxonomyRow }>(base + '/' + selected, { signal })).data.data,
    enabled: Boolean(selected),
    retry: false,
  })
  const item = selected ? detail.data : undefined
  const parents = list.data?.meta.danh_muc_cha ?? []
  const parentById = new Map(parents.map((parent) => [parent.ma_danh_muc, parent]))

  async function refresh() {
    await Promise.all([
      client.invalidateQueries({ queryKey: ['admin-taxonomy', kind] }),
      client.invalidateQueries({ queryKey: ['admin-taxonomy-detail', kind] }),
      client.invalidateQueries({ queryKey: ['catalog-categories'] }),
      client.invalidateQueries({ queryKey: ['catalog-brands'] }),
      client.invalidateQueries({ queryKey: ['catalog'] }),
      client.invalidateQueries({ queryKey: ['store-home'] }),
    ])
  }
  const save = useMutation({
    mutationFn: async ({ values, logo, id }: { values: object; logo?: File; id: string | null }) => {
      const response = id
        ? await http.patch<{ data: TaxonomyRow }>(base + '/' + id, values)
        : await http.post<{ data: TaxonomyRow }>(base, values)
      const saved = rowId(response.data.data)
      setSelected(saved)
      if (logo) {
        const file = new FormData()
        file.append('logo', logo)
        try {
          await http.post(base + '/' + saved + '/logo', file)
        } catch (error) {
          throw new Error('Đã lưu thương hiệu. Logo chưa tải lên được. ' + apiError(error))
        }
      }
    },
    onSuccess: () => setNotice('Đã lưu ' + word + '.'),
    onSettled: refresh,
  })
  const remove = useMutation({
    mutationFn: async (id: string) => { await http.delete(base + '/' + id) },
    onSuccess: () => {
      setConfirm(false)
      setSelected(null)
      setNotice('Đã xóa ' + word + '.')
      if (list.data?.data.length === 1) setPage((value) => Math.max(value - 1, 1))
    },
    onError: () => setConfirm(false),
    onSettled: refresh,
  })
  const busy = save.isPending || remove.isPending

  function open(id: string) {
    save.reset()
    remove.reset()
    setNotice('')
    setSelected(id)
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setNotice('')
    const form = new FormData(event.currentTarget)
    const name = String(form.get('name')).trim()
    const path = String(form.get('slug')).trim() || slug(name)
    const selectedLogo = form.get('logo')
    save.mutate({
      id: selected,
      logo: selectedLogo instanceof File && selectedLogo.size ? selectedLogo : undefined,
      values: {
        duong_dan_tinh: path,
        trang_thai_hien_thi: form.get('visible') === 'on',
        ...(brand
          ? { ten_thuong_hieu: name, quoc_gia: String(form.get('country')).trim() || null }
          : { ten_danh_muc: name, ma_danh_muc_cha: form.get('parent') || null, mo_ta: String(form.get('description')).trim() || null }),
      },
    })
  }

  const blocked = item && (item.products_count > 0 || Boolean(item.children_count))
  const logoUrl = (url: string) => url.startsWith('/api/') ? (http.defaults.baseURL ?? '') + url : url

  return (
    <>
      <Heading action={<button className="primary" disabled={busy} onClick={() => open('')}><Plus size={18} /> Thêm {word}</button>}>
        {brand ? 'Thương hiệu' : 'Danh mục sản phẩm'}
      </Heading>
      {notice && <p role="status">{notice}</p>}
      {(save.isError || remove.isError) && <p role="alert" className="notice warn">{apiError(save.error ?? remove.error)}</p>}
      <div className="admin-split">
        <div className="table-wrap">
          <form className="table-controls" onSubmit={(event) => {
            event.preventDefault()
            setSearch(String(new FormData(event.currentTarget).get('q')).trim())
            setPage(1)
          }}>
            <input type="search" name="q" aria-label={'Tìm ' + word} placeholder={'Tìm ' + word} />
            <button className="secondary">Tìm</button>
          </form>
          {list.isPending ? <p role="status">Đang tải…</p>
            : list.isError ? <div role="alert">{apiError(list.error)} <button className="link" onClick={() => list.refetch()}>Thử lại</button></div>
              : !list.data?.data.length ? <Empty>Không có dữ liệu phù hợp.</Empty>
                : <div className="admin-table"><div className="table-scroll"><table>
                  <thead><tr><th>Tên</th><th>Sản phẩm</th><th>Trạng thái</th><th>Thao tác</th></tr></thead>
                  <tbody>{list.data.data.map((row) => (
                    <tr key={rowId(row)} className={selected === rowId(row) ? 'current' : undefined}>
                      <td>
                        {row.logo_url && <img src={logoUrl(row.logo_url)} alt="" width={32} height={32} />}{' '}
                        {rowName(row)}
                        {row.ma_danh_muc_cha && <div className="muted">Cha: {parentById.get(row.ma_danh_muc_cha)?.ten_danh_muc}</div>}
                      </td>
                      <td>{row.products_count}</td>
                      <td><Status>{row.trang_thai_hien_thi ? 'Hiển thị' : 'Đang ẩn'}</Status></td>
                      <td><button className="link" disabled={busy} onClick={() => open(rowId(row))}>Chi tiết</button></td>
                    </tr>
                  ))}</tbody>
                </table></div></div>}
          {list.data && (list.data.meta.last_page > 1 || page > 1) && (
            <nav aria-label={'Phân trang ' + word} className="actions">
              <button className="secondary" disabled={page <= 1} onClick={() => setPage(page - 1)}>Trang trước</button>
              <span>Trang {page} / {list.data.meta.last_page}</span>
              <button className="secondary" disabled={page >= list.data.meta.last_page} onClick={() => setPage(page + 1)}>Trang sau</button>
            </nav>
          )}
        </div>
        {selected && detail.isPending && <p role="status">Đang tải chi tiết…</p>}
        {selected && detail.isError && <div role="alert">{apiError(detail.error)} <button className="link" onClick={() => detail.refetch()}>Thử lại</button></div>}
        {(selected === '' || item) && (
          <form className="panel" key={selected} onSubmit={submit}>
            <h3>{item ? 'Chi tiết ' : 'Thêm '}{word}</h3>
            <Field title={'Tên ' + word}><input name="name" required maxLength={brand ? 100 : 150} defaultValue={rowName(item)} /></Field>
            <Field title="Slug"><input name="slug" maxLength={brand ? 120 : 180} pattern="[a-z0-9]+(-[a-z0-9]+)*" defaultValue={item?.duong_dan_tinh} /></Field>
            {brand ? (
              <>
                <Field title="Quốc gia"><input name="country" maxLength={100} defaultValue={item?.quoc_gia ?? ''} /></Field>
                {item?.logo_url && <img src={logoUrl(item.logo_url)} alt={'Logo ' + rowName(item)} width={64} height={64} />}
                <Field title="Logo thương hiệu"><input name="logo" type="file" accept="image/jpeg,image/png,image/webp" /></Field>
              </>
            ) : (
              <>
                <Field title="Danh mục cha"><select name="parent" defaultValue={item?.ma_danh_muc_cha ?? ''}>
                  <option value="">Không có</option>
                  {parents.filter((parent) => parent.ma_danh_muc !== selected).map((parent) => (
                    <option key={parent.ma_danh_muc} value={parent.ma_danh_muc}>{parent.ten_danh_muc}</option>
                  ))}
                </select></Field>
                <Field title="Mô tả"><textarea name="description" maxLength={4000} defaultValue={item?.mo_ta ?? ''} /></Field>
              </>
            )}
            <Field title="Hiển thị"><input name="visible" type="checkbox" defaultChecked={item?.trang_thai_hien_thi ?? true} /></Field>
            {blocked && <p className="notice warn">Còn {item.children_count ? 'danh mục con' : 'sản phẩm liên kết'}. Hãy chuyển các liên kết trước khi xóa.</p>}
            <div className="row">
              {item && <button type="button" className="secondary" disabled={busy || blocked} onClick={() => setConfirm(true)}>Xóa</button>}
              <button className="primary" disabled={busy || (!brand && list.isPending)}>{save.isPending ? 'Đang lưu…' : 'Lưu thay đổi'}</button>
            </div>
          </form>
        )}
      </div>
      {confirm && item && <Modal title={'Xóa ' + word} onClose={() => setConfirm(false)}>
        <p>Xóa “{rowName(item)}”?</p>
        <div className="actions">
          <button className="secondary" disabled={busy} onClick={() => setConfirm(false)}>Hủy</button>
          <button className="primary" disabled={busy} onClick={() => remove.mutate(rowId(item))}>Xác nhận xóa</button>
        </div>
      </Modal>}
    </>
  )
}
