export type Versions = { phien_ban_bo_loc: number; phien_ban_ngu_canh: number }

export type ChatSession = Versions & {
  ma_phien_chat: string
  tieu_de_phien: string | null
  ngay_cap_nhat: string
  chi_doc: boolean
  che_do: 'bot' | 'admin' | 'cho_admin' | 'da_dong'
  bo_loc: Record<string, string | number | boolean | string[]>
  ngu_canh_het_han: string | null
}

export type ProductCard = {
  ma_san_pham: string
  ma_bien_the: string
  ten_san_pham: string
  ma_sku: string
  duong_dan_tinh: string
  gia_ban: number
  con_hang: boolean
  minh_hoa: boolean
  mau_sac?: string | null
  kich_thuoc_khung?: string | null
  khung_tham_khao?: string[]
  xep_hang?: { ly_do: string[]; uu_tien_chua_dat: string[]; can_cu_muc_dich?: string }
}

export type ChatMessage = {
  ma_tin_nhan: string
  ma_phien_chat: string
  ma_yeu_cau: string | null
  nguoi_gui: 'nguoi_dung' | 'bot' | 'quan_tri_vien'
  noi_dung: string
  che_do?: string
  san_pham?: ProductCard[]
  nguon?: { ma_nguon: string; tieu_de: string; nhan?: string; phien_ban: number; ma_doan: string }[]
  vi_tri_tham_chieu?: number[]
}

export type ChatTurn = Versions & { ma_yeu_cau: string; noi_dung: string; xac_nhan_cong_khai?: true }
export type HistoryPage = { data: ChatMessage[]; meta: { after_id: string; has_more: boolean } }
export type History = { messages: ChatMessage[]; cursor: string }
export type Room = History & { session: ChatSession }

export function isChatId(id: unknown): id is string {
  return typeof id === 'string' && /^[1-9]\d{0,19}$/.test(id)
}

export function versions(session: Versions): Versions {
  const { phien_ban_bo_loc, phien_ban_ngu_canh } = session
  if (![phien_ban_bo_loc, phien_ban_ngu_canh].every(n => Number.isSafeInteger(n) && n >= 0)) {
    throw new Error('Phiên thiếu thông tin đồng bộ.')
  }
  return { phien_ban_bo_loc, phien_ban_ngu_canh }
}

export function newTurn(session: ChatSession, input: string, consent: boolean): ChatTurn {
  const text = input.trim()
  if (!text || [...text].length > 1000 || session.chi_doc || session.che_do !== 'bot') {
    throw new Error('Không thể gửi tin nhắn này.')
  }
  return {
    ...versions(session), ma_yeu_cau: crypto.randomUUID(), noi_dung: text,
    ...(consent ? { xac_nhan_cong_khai: true as const } : {}),
  }
}

// BIGINT được giữ nguyên dưới dạng chuỗi. UUID của khách và bot giống nhau trong cùng lượt.
export async function readHistory(
  id: string, page: (after: string) => Promise<HistoryPage>, signal: AbortSignal,
  previous?: History, live?: ChatMessage,
): Promise<History> {
  if (previous?.messages.some(m => m.ma_phien_chat !== id) || (live && live.ma_phien_chat !== id)) {
    throw new Error('Không thể gộp tin nhắn từ hai phiên.')
  }
  let cursor = previous?.cursor ?? '0'
  const messages = new Map(previous?.messages.map(m => [m.ma_tin_nhan, m]))
  while (true) {
    signal.throwIfAborted()
    const { data, meta } = await page(cursor)
    signal.throwIfAborted()
    let last = cursor
    for (const message of data) {
      const key = message.ma_tin_nhan
      if (message.ma_phien_chat !== id || !isChatId(key) || BigInt(key) < BigInt(last)) {
        throw new Error('Lịch sử không khớp với phiên đang mở.')
      }
      // Tin vừa gửi có giải thích xếp hạng. Chỉ giữ khi thẻ và nguồn vẫn còn hiệu lực.
      const fresh = live && live.ma_tin_nhan === key && message.nguoi_gui === 'bot'
        && message.ma_yeu_cau === live.ma_yeu_cau && live.che_do === message.che_do
        && sameEvidence(live, message)
      messages.set(key, fresh ? live : message)
      last = key
    }
    if (meta.after_id !== last || typeof meta.has_more !== 'boolean' || (meta.has_more && last === cursor)) {
      throw new Error('Không xác định được trang tin tiếp theo.')
    }
    cursor = last
    if (!meta.has_more) break
  }
  if (live && !messages.has(live.ma_tin_nhan)) throw new Error('Chưa đồng bộ được tin mới.')
  return { messages: [...messages.values()], cursor }
}

function sameEvidence(a: ChatMessage, b: ChatMessage) {
  const signature = (message: ChatMessage) => JSON.stringify([
    message.san_pham?.map(p => [p.ma_san_pham, p.ma_bien_the, p.ma_sku, p.gia_ban, p.con_hang, p.minh_hoa, p.mau_sac, p.kich_thuoc_khung]),
    message.nguon?.map(s => [s.ma_nguon, s.phien_ban, s.ma_doan]),
  ])
  return signature(a) === signature(b)
}

export const money = (price: number) => Number(price).toLocaleString('vi-VN', { style: 'currency', currency: 'VND' })

export function sessionTitle(session: ChatSession) {
  const title = session.tieu_de_phien
  return title && title !== 'Tư vấn tại cửa hàng' ? title : 'Tư vấn #' + session.ma_phien_chat
}

const labels: Record<string, string> = {
  di_hoc: 'Đi học', di_lam: 'Đi làm', duong_mon: 'Đường mòn', di_tour: 'Đi tour',
  toc_do: 'Tốc độ', the_thao: 'Thể thao', 'dia-hinh': 'Xe địa hình', 'duong-truong': 'Xe đường trường',
  'do-thi': 'Xe đô thị', gravel: 'Gravel', 'mu-bao-hiem': 'Mũ bảo hiểm', 'binh-nuoc': 'Bình nước',
  'bom-xe': 'Bơm xe', 'den-xe': 'Đèn xe',
}

export function criteria({ bo_loc: filters }: ChatSession) {
  return [
    ...(Array.isArray(filters.muc_dich) ? filters.muc_dich.map(p => labels[p]) : []),
    labels[String(filters.danh_muc)] ?? (filters.nhom === 'phu-kien' ? 'Phụ kiện' : null),
    filters.gia_tu && (filters.gom_gia_tu ? 'Từ ' : 'Trên ') + money(Number(filters.gia_tu)),
    filters.gia_den && (filters.gom_gia_den ? 'Đến ' : 'Dưới ') + money(Number(filters.gia_den)),
    filters.chieu_cao_cm && filters.chieu_cao_cm + ' cm',
    filters.kich_thuoc_khung && 'Khung ' + filters.kich_thuoc_khung,
    filters.mau_sac, filters.co_3d && 'Có 3D',
  ].filter(Boolean).join(' · ')
}
