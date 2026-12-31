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
  co_3d?: boolean
  mau_sac?: string | null
  kich_thuoc_khung?: string | null
  khung_tham_khao?: string[]
  xep_hang?: { ly_do: string[]; uu_tien_chua_dat: string[]; can_cu_muc_dich?: string }
}

export type Citation = { ma_nguon: string; tieu_de: string; nhan?: string; phien_ban: number; ma_doan: string }

export type ChatMessage = {
  ma_tin_nhan: string
  ma_phien_chat: string
  ma_yeu_cau: string | null
  nguoi_gui: 'nguoi_dung' | 'bot' | 'quan_tri_vien'
  noi_dung: string
  che_do?: string
  kenh_tra_loi?: 'noi_bo' | 'mysql' | 'rag' | 'mysql_rag' | 'gemini'
  san_pham?: ProductCard[]
  mau_tham_khao?: ProductCard[]
  cho_xem_them?: boolean
  ngoai_ngan_sach?: { moc_gia: number; chenh_lech: number }
  phien_ban_ngu_canh?: number
  phien_ban_bo_loc?: number
  nguon?: Citation[]
  vi_tri_tham_chieu?: number[]
}

// Chỉ hiển thị nhãn khi thẻ hoặc nguồn còn tồn tại trong phiên bản đang đọc.
export function evidenceLabel(message: ChatMessage): string | null {
  if (message.nguoi_gui !== 'bot') return null
  const hasCards = message.san_pham?.length || message.mau_tham_khao?.length
  const hasSources = message.nguon?.length
  switch (message.kenh_tra_loi) {
    case 'mysql': return hasCards ? 'Danh mục VELO7' : null
    case 'mysql_rag': return hasCards && hasSources ? 'Danh mục và tài liệu VELO7' : null
    case 'rag': return hasSources ? 'Tài liệu VELO7' : null
    case 'gemini': return hasSources ? 'Gemini · Theo tài liệu VELO7' : null
    default: return null
  }
}

export type ChatTurn = Versions & { ma_yeu_cau: string; noi_dung: string; xac_nhan_cong_khai?: true }
export type HistoryPage = { data: ChatMessage[]; meta: { after_id: string; has_more: boolean } }
export type History = { messages: ChatMessage[]; cursor: string }
export type Room = History & { session: ChatSession }

export function isChatId(id: unknown): id is string {
  return typeof id === 'string' && /^[1-9]\d{0,19}$/.test(id)
}

export function citationPath(ref: Citation) {
  if (typeof ref.ma_nguon !== 'string' || !/^[a-z0-9-]{1,100}$/.test(ref.ma_nguon)
      || !Number.isSafeInteger(ref.phien_ban) || ref.phien_ban < 1 || ref.phien_ban > 9999999999
      || !isChatId(ref.ma_doan)) throw new Error('Mã trích dẫn không hợp lệ.')
  return '/api/v1/chat/knowledge/' + ref.ma_nguon + '/' + ref.phien_ban
}

type PublishedSource = Pick<Citation, 'ma_nguon' | 'phien_ban'> & { doan: { ma_doan: string; noi_dung: string }[] }

export function citedText(ref: Citation, source: PublishedSource) {
  const chunk = source?.ma_nguon === ref.ma_nguon && source.phien_ban === ref.phien_ban && Array.isArray(source.doan)
    ? source.doan.find(row => row.ma_doan === ref.ma_doan) : null
  if (typeof chunk?.noi_dung !== 'string' || !chunk.noi_dung.trim()) throw new Error('Không tìm thấy đoạn được trích dẫn.')
  return chunk.noi_dung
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
  const card = (p: ProductCard) => [p.ma_san_pham, p.ma_bien_the, p.ma_sku, p.ten_san_pham, p.duong_dan_tinh,
    p.gia_ban, p.con_hang, p.minh_hoa, p.mau_sac, p.kich_thuoc_khung, p.co_3d]
  const signature = (message: ChatMessage) => JSON.stringify([
    message.kenh_tra_loi,
    message.san_pham?.map(card), message.mau_tham_khao?.map(card),
    message.ngoai_ngan_sach?.moc_gia, message.ngoai_ngan_sach?.chenh_lech, message.cho_xem_them,
    message.nguon?.map(s => [s.ma_nguon, s.phien_ban, s.ma_doan]),
  ])
  return signature(a) === signature(b)
}

export const money = (price: number) => Number(price).toLocaleString('vi-VN', { style: 'currency', currency: 'VND' })

// Chỉ đưa lựa chọn cho lượt cuối của đúng phiên bản. Nút gửi câu chữ như khi khách tự nhập.
export function budgetChoices(session: ChatSession, last?: ChatMessage): string[] {
  if (!last || last.nguoi_gui !== 'bot' || last.ma_phien_chat !== session.ma_phien_chat
      || session.chi_doc || session.che_do !== 'bot'
      || last.phien_ban_ngu_canh !== session.phien_ban_ngu_canh
      || last.phien_ban_bo_loc !== session.phien_ban_bo_loc) return []
  if (session.bo_loc.nhom === 'xe-dap' && last.che_do === 'tu_van'
      && !last.ngoai_ngan_sach && !last.cho_xem_them && last.san_pham?.length === 1
      && last.san_pham[0].con_hang && last.san_pham[0].xep_hang
      && (!last.vi_tri_tham_chieu || last.vi_tri_tham_chieu.length === 1)) {
    return ['Nói ngắn gọn', 'Giải thích kỹ hơn']
  }
  if (session.bo_loc.nhom === 'xe-dap' && !last.vi_tri_tham_chieu && !last.ngoai_ngan_sach
      && !last.cho_xem_them && (last.che_do === 'tu_van' || last.che_do === 'so_sanh')
      && (last.san_pham?.filter(card => card.con_hang).length ?? 0) >= 2) {
    return ['Bạn chọn xe nào và vì sao?']
  }
  const limit = session.bo_loc.gia_den
  if (typeof limit !== 'number' || !Number.isSafeInteger(limit) || limit <= 0) return []
  const offer = last.ngoai_ngan_sach
  if (offer) {
    const [bike] = last.san_pham ?? []
    if (!bike?.con_hang || offer.moc_gia !== limit || !Number.isSafeInteger(bike.gia_ban)
        || offer.chenh_lech < 0 || bike.gia_ban - limit !== offer.chenh_lech
        || (offer.chenh_lech === 0 && session.bo_loc.gom_gia_den !== false)) return []
    return ['Giữ ngân sách', 'Tối đa ' + money(bike.gia_ban)]
  }
  if (last.che_do === 'khong_khop' && session.bo_loc.nhom !== 'phu-kien') {
    const { mau_sac, thuong_hieu, co_3d, chat_lieu } = session.bo_loc
    const remove = mau_sac ? 'Bỏ lọc màu' : thuong_hieu ? 'Bỏ lọc hãng'
      : co_3d ? 'Bỏ lọc 3D' : chat_lieu ? 'Bỏ lọc chất liệu' : null
    if (remove) return last.cho_xem_them ? [remove, 'Xem xe ngoài ngân sách'] : [remove]
  }
  return last.cho_xem_them ? ['Giữ ngân sách', 'Xem xe ngoài ngân sách'] : []
}

export function sessionTitle(session: ChatSession) {
  const title = session.tieu_de_phien
  return title && title !== 'Tư vấn tại cửa hàng' ? title : 'Tư vấn #' + session.ma_phien_chat
}

const labels: Record<string, string> = {
  tiet_kiem: 'Ưu tiên tiết kiệm', moi_tap: 'Mới tập', mang_xe: 'Cần xe nhẹ',
  doc: 'Có dốc', bang: 'Đường bằng', nhua: 'Đường nhựa', go_ghe: 'Đường gồ ghề',
  di_hoc: 'Đi học', di_lam: 'Đi làm', duong_mon: 'Đường mòn', di_tour: 'Đi tour',
  toc_do: 'Tốc độ', the_thao: 'Tập thể thao', 'dia-hinh': 'Xe địa hình', 'duong-truong': 'Xe đường trường',
  'do-thi': 'Xe đô thị', gravel: 'Gravel', 'mu-bao-hiem': 'Mũ bảo hiểm', 'binh-nuoc': 'Bình nước',
  'bom-xe': 'Bơm xe', 'den-xe': 'Đèn xe',
}

export function criteria({ bo_loc: filters }: ChatSession) {
  return [
    ...(Array.isArray(filters.muc_dich) ? filters.muc_dich.map(p => labels[p]) : []),
    labels[String(filters.danh_muc)] ?? (filters.nhom === 'phu-kien' ? 'Phụ kiện' : null),
    filters.gia_tu && (filters.gom_gia_tu ? 'Từ ' : 'Trên ') + money(Number(filters.gia_tu)),
    filters.gia_mong_muon && filters.gia_mong_muon !== filters.gia_den && !filters.gia_re_nhat
      && 'Ưu tiên gần ' + money(Number(filters.gia_mong_muon)),
    filters.gia_den && (filters.gom_gia_den ? 'Đến ' : 'Dưới ') + money(Number(filters.gia_den)),
    filters.gia_re_nhat && 'Giá thấp nhất',
    filters.chieu_cao_cm && filters.chieu_cao_cm + ' cm',
    filters.quang_duong_km && String(filters.quang_duong_km).replace('.', ',') + ' km',
    ...(Array.isArray(filters.boi_canh_di_xe) ? filters.boi_canh_di_xe.map(key => labels[key]) : []),
    filters.kich_thuoc_khung && 'Khung ' + filters.kich_thuoc_khung,
    filters.phong_cach === 'the_thao' && 'Thích dáng thể thao',
    filters.mau_sac, filters.uu_tien_mau_sac && 'Ưu tiên màu ' + String(filters.uu_tien_mau_sac).toLowerCase(),
    Array.isArray(filters.loai_tru_mau_sac) && filters.loai_tru_mau_sac.length > 0
      && 'Loại màu ' + filters.loai_tru_mau_sac.join(', ').toLowerCase(),
    filters.co_3d && 'Có 3D',
  ].filter(Boolean).join(' · ')
}
