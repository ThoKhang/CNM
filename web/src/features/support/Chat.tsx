import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link, useSearchParams } from 'react-router'
import { ArrowUpRight, Bike, BookOpen, Box, BriefcaseBusiness, Eraser, GraduationCap, History as HistoryIcon, Maximize2,
  MessageCircle, Minus, Mountain, Plus, RefreshCw, Send } from 'lucide-react'
import { Account } from '../account/Account'
import { useAuth } from '../auth/useAuth'
import { previewBike } from '../catalog/sample'
import { Modal } from '../../components/Modal'
import { SearchBox } from '../../components/UI'
import { loadCitation } from './api'
import { budgetChoices, criteria, evidenceLabel, money, sessionTitle, type ChatMessage, type ChatSession, type Citation, type ProductCard } from './conversation'
import { useChat, useSessionList } from './useChat'
import './support.css'

type SessionList = ReturnType<typeof useSessionList>
const date = new Intl.DateTimeFormat('vi-VN', { dateStyle: 'short', timeStyle: 'short' })

function SessionLabel({ session }: { session: ChatSession }) {
  return <>
    <strong>{sessionTitle(session)}</strong>
    <span>{session.chi_doc ? 'Chỉ đọc · ' : ''}{date.format(new Date(session.ngay_cap_nhat))}</span>
  </>
}

function MoreSessions({ list }: { list: SessionList }) {
  if (list.isPending) return <p role="status">Đang tải lịch sử…</p>
  if (list.isError) return <p role="alert">Không tải được lịch sử. <button className="link"
    onClick={() => void (list.isFetchNextPageError ? list.fetchNextPage() : list.refetch())}>Thử lại</button></p>
  if (!list.sessions.length) return <p className="muted">Chưa có cuộc trò chuyện nào.</p>
  return list.hasNextPage && <button className="link" disabled={list.isFetching}
    onClick={() => void list.fetchNextPage()}>{list.isFetching ? 'Đang tải…' : 'Xem thêm cuộc trò chuyện'}</button>
}

function AccountHistory() {
  const list = useSessionList()
  return (
    <Account title="Lịch sử tư vấn" action={
      <Link className="primary" to="/tu-van?phien=moi"><Plus size={18} /> Trò chuyện mới</Link>
    }>
      {list.sessions.map(session => (
        <Link key={session.ma_phien_chat} className="panel row chat-history-link" to={'/tu-van?phien=' + session.ma_phien_chat}>
          <MessageCircle color="var(--accent)" />
          <div><SessionLabel session={session} /></div>
          <ArrowUpRight />
        </Link>
      ))}
      <MoreSessions list={list} />
    </Account>
  )
}

function CustomerView({ history = false }: { history?: boolean }) {
  const { isAdmin, isCheckingSession, sessionCheckFailed, isLoggingOut } = useAuth()
  if (sessionCheckFailed) return <p className="container notice">Cần kiểm tra lại tài khoản trước khi mở tư vấn.</p>
  if (isCheckingSession || isLoggingOut) return <p className="container notice" role="status">Đang kiểm tra phiên…</p>
  if (isAdmin) return <p className="container notice">Tư vấn dành cho khách hàng. <Link className="link" to="/admin">Về quản trị</Link></p>
  return history ? <AccountHistory /> : <ChatRoom />
}

export function History() {
  return <CustomerView history />
}

export function Chat() {
  return <CustomerView />
}

function Sidebar({ selected, select }: { selected: string; select: (id: string) => void }) {
  const { isUser } = useAuth()
  const list = useSessionList()
  const [search, setSearch] = useState('')
  const match = (s: string) => s.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replaceAll('đ', 'd')
  const filtered = list.sessions.filter(row => match(sessionTitle(row)).includes(match(search.trim())))
  return (
    <aside className="panel" id="chat-history">
      <h3>Cuộc trò chuyện</h3>
      <SearchBox value={search} onChange={setSearch} placeholder="Tìm trong lịch sử đã tải" />
      <div className="threads">
        {filtered.map(row => (
          <button key={row.ma_phien_chat} className={row.ma_phien_chat === selected ? 'active' : ''}
            aria-current={row.ma_phien_chat === selected ? 'page' : undefined} onClick={() => select(row.ma_phien_chat)}>
            <SessionLabel session={row} />
          </button>
        ))}
        {!!list.sessions.length && !filtered.length && <p>Không có kết quả.</p>}
      </div>
      <MoreSessions list={list} />
      <button className="primary" onClick={() => select('moi')}><Plus size={18} /> Trò chuyện mới</button>
      {isUser ? <Link to="/tai-khoan/tu-van" className="link">Lịch sử tư vấn →</Link>
        : <small className="muted">Lịch sử khách gắn với phiên trên trình duyệt này.</small>}
    </aside>
  )
}

function productUrl(card: ProductCard) {
  return '/san-pham/' + encodeURIComponent(card.duong_dan_tinh) + '?ma_bien_the=' + encodeURIComponent(card.ma_bien_the)
}

function SourceDialog({ source, close }: { source: Citation; close: () => void }) {
  const query = useQuery({
    queryKey: ['chat-source', source.ma_nguon, source.phien_ban, source.ma_doan],
    queryFn: ({ signal }) => loadCitation(source, signal),
    retry: false, gcTime: 0,
  })
  return (
    <Modal title={source.tieu_de} onClose={close} className="chat-citation">
      <small>Nguồn tư vấn · Phiên bản {source.phien_ban} · Đoạn {source.ma_doan}</small>
      {query.isPending ? <p role="status">Đang kiểm tra nguồn…</p>
        : query.isError ? <p role="alert">Không đọc được đoạn trích này. Nguồn có thể đã thay đổi hoặc hết hạn.{' '}
          <button className="link" onClick={() => void query.refetch()} disabled={query.isFetching}>Thử lại</button></p>
          : <p>{query.data}</p>}
    </Modal>
  )
}

function frameLabel(card: ProductCard) {
  const frame = card.kich_thuoc_khung
  return frame && frame !== 'khong_ap_dung' ? 'Khung ' + frame : null
}

function ProductSuggestion({ card, position, target }: { card: ProductCard; position: number; target?: string }) {
  const preview = card.co_3d === true && previewBike(card.duong_dan_tinh)
  const ranking = card.xep_hang
  return (
    <div className="chat-product">
      <Link className="chat-sku" to={productUrl(card)} target={target} rel="noopener">
        <strong>{position}. {card.ten_san_pham}</strong>
        <b>{money(card.gia_ban)}</b>
        <small>{[card.ma_sku, card.mau_sac, frameLabel(card), card.con_hang ? 'Còn hàng' : 'Hết hàng',
          card.minh_hoa && 'Minh họa'].filter(Boolean).join(' · ')}</small>
        {!!card.khung_tham_khao?.length && <small>Cỡ tham khảo {card.khung_tham_khao.join(' hoặc ')}</small>}
        {ranking?.ly_do.length ? <small>{ranking.ly_do.join(' · ')}</small>
          : ranking?.can_cu_muc_dich === 'danh_muc' && <small>Gợi ý theo dòng xe</small>}
        {!!ranking?.uu_tien_chua_dat.length && <small>Chưa đáp ứng {ranking.uu_tien_chua_dat.join(', ')}</small>}
      </Link>
      {preview && preview.wheel && <Link className="chat-model" to={'/xe-3d/' + preview.id} target={target}
        rel="noopener" aria-label={'Xem 3D ' + card.ten_san_pham}><Box size={16} /> Xem 3D <ArrowUpRight size={14} /></Link>}
    </div>
  )
}

type BubbleProps = { message: ChatMessage; latest: boolean; target?: string; children?: React.ReactNode }

function MessageBubble({ message, latest, target, children }: BubbleProps) {
  const [citation, setCitation] = useState<Citation | null>(null)
  const customer = message.nguoi_gui === 'nguoi_dung'
  const evidence = evidenceLabel(message)
  const offer = message.ngoai_ngan_sach
  return (
    <article className={'bubble ' + (customer ? 'customer' : 'bot')}>
      {message.nguoi_gui === 'quan_tri_vien' && <strong>Nhân viên</strong>}
      {evidence && <small className="chat-evidence">{evidence}</small>}
      {offer && <div className="chat-budget-note">
        <strong>Ngoài ngân sách</strong>
        <span>{offer.chenh_lech > 0 ? '+' + money(offer.chenh_lech) : 'Bằng mốc giá đã loại'}</span>
      </div>}
      <p>{message.noi_dung}</p>
      {!!message.mau_tham_khao?.length && <details className="chat-examples" open={latest}>
        <summary>{message.mau_tham_khao.length} mẫu tham khảo · Chưa xác nhận cỡ</summary>
        {message.mau_tham_khao.map((card, index) => (
          <Link key={card.ma_bien_the} to={productUrl(card)} target={target} rel="noopener">
            <strong>{index + 1}. {card.ten_san_pham}</strong>
            <span>{[card.mau_sac, frameLabel(card), card.minh_hoa && 'Minh họa'].filter(Boolean).join(' · ')}</span>
            <b>{money(card.gia_ban)}</b>
            <ArrowUpRight size={16} aria-hidden="true" />
          </Link>
        ))}
      </details>}
      {message.san_pham?.map((card, index) => (
        <ProductSuggestion key={card.ma_bien_the} card={card} target={target}
          position={message.vi_tri_tham_chieu?.[index] ?? index + 1} />
      ))}
      {message.nguon?.map(source => (
        <button type="button" className="chat-source" key={source.ma_doan} aria-haspopup="dialog" onClick={() => setCitation(source)}>
          <BookOpen size={16} aria-hidden="true" />
          {source.nhan ? '[' + source.nhan + '] ' : 'Nguồn · '}{source.tieu_de}
        </button>
      ))}
      {citation && <SourceDialog source={citation} close={() => setCitation(null)} />}
      {children}
    </article>
  )
}

function useWait({ from, until }: { from: number; until: number }) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (until <= Date.now()) return
    const timer = window.setInterval(() => {
      setNow(Date.now())
      if (Date.now() >= until) clearInterval(timer)
    }, 1000)
    return () => clearInterval(timer)
  }, [until])
  return Math.max(0, Math.ceil((until - Math.max(from, now)) / 1000))
}

function ChatRoom() {
  const [params, navigate] = useSearchParams()
  const chat = useChat(params.get('phien') ?? 'moi', phien => navigate({ phien }, { replace: true }))
  const [historyOpen, setHistoryOpen] = useState(params.has('lich-su'))
  function select(phien: string) {
    setHistoryOpen(false)
    if (phien === 'moi' && chat.selected === 'moi' && !chat.activity) chat.edit('')
    navigate({ phien })
  }
  return (
    <div className="chat-grid container">
      <div className="chat-tools">
        <button aria-expanded={historyOpen} aria-controls="chat-history" onClick={() => setHistoryOpen(!historyOpen)}>
          <HistoryIcon size={18} /> {historyOpen ? 'Ẩn lịch sử' : 'Lịch sử'}
        </button>
        <button onClick={() => select('moi')}><Plus size={18} /> Trò chuyện mới</button>
      </div>
      <Sidebar selected={chat.selected} select={select} />
      <ChatPanel chat={chat} select={select} />
    </div>
  )
}

const starters = [
  { question: 'Đi học dưới 7 triệu', icon: GraduationCap },
  { question: 'Xe địa hình', icon: Mountain },
  { question: 'Đi làm dưới 10 triệu', icon: BriefcaseBusiness },
]

type ChatPanelProps = {
  chat: ReturnType<typeof useChat>
  select: (id: string) => void
  minimize?: () => void
}

export function ChatPanel({ chat, select, minimize }: ChatPanelProps) {
  const { activity, room, draft, issue, retry, locked } = chat
  const [confirm, setConfirm] = useState<string | null>(null)
  const history = useRef<HTMLDivElement>(null)
  const remaining = useWait(chat.wait)
  const disabled = locked || remaining > 0
  const session = room?.session
  const summary = session && criteria(session)
  const ready = session?.che_do === 'bot' && !session.chi_doc
  const length = [...draft.trim()].length
  const last = room?.messages.at(-1)
  const choices = session && !retry && !issue ? budgetChoices(session, last) : []
  const sending = activity === 'sending'
  const canLeave = !activity && !retry && !length
  useLayoutEffect(() => {
    const el = history.current
    if (!el) return
    const last = el.lastElementChild
    // Với câu trả lời dài, giữ đầu câu và thứ tự xe đầu tiên trong vùng đọc.
    if (last && last.clientHeight > el.clientHeight) {
      el.scrollTop += last.getBoundingClientRect().top - el.getBoundingClientRect().top
    } else {
      el.scrollTop = el.scrollHeight
    }
  }, [room?.messages, activity])
  return (
    <>
      <section className="panel chat-room" aria-label="Trợ lý VELO7">
        <div className="row chat-header">
          <h3 className="actions"><span className="chat-logo"><Bike size={24} aria-hidden="true" /></span>Trợ lý VELO7</h3>
          {minimize ? <div className="actions">
            {session && <button className="link" aria-label="Trò chuyện mới" title="Trò chuyện mới"
              disabled={!canLeave} onClick={() => select('moi')}><Plus size={19} /></button>}
            {canLeave ? <Link className="link" aria-label="Mở trang tư vấn" title="Mở trang tư vấn"
              to={'/tu-van?phien=' + chat.selected}><Maximize2 size={17} /></Link>
              : <button className="link" disabled aria-label="Mở trang tư vấn" title="Gửi hoặc xóa tin nhắn trước khi chuyển trang">
                <Maximize2 size={17} /></button>}
            <button className="link" onClick={minimize} aria-label="Thu nhỏ trò chuyện" title="Thu nhỏ (Esc)">
              <Minus size={22} />
            </button>
          </div> : session && <div className="actions">
            <button className="link" onClick={() => void chat.reload()} disabled={!!activity} aria-label="Tải lại cuộc trò chuyện">
              <RefreshCw size={16} />
            </button>
            {ready && <button className="secondary" onClick={() => setConfirm(chat.selected)} disabled={disabled || !!retry}>
              <Eraser size={16} /> Xóa bộ nhớ
            </button>}
          </div>}
        </div>
        {summary ? <small className="chat-criteria">{summary}</small> : <hr />}
        <div className="messages" ref={history} role="log" aria-label="Tin nhắn tư vấn" aria-live="polite">
          {!room?.messages.length && !locked && !issue && !retry && (
            <div className="welcome">
              <div className="chat-intro">
                <h2 className="display">Chọn xe cùng VELO7</h2>
                <p>Bạn đi đâu mỗi ngày và dự định chi bao nhiêu?</p>
              </div>
              <div className="suggestions">
                {starters.map(({ question, icon: Icon }) => (
                  <button key={question} className="secondary" disabled={disabled || !!retry || !!length} onClick={() => void chat.send(question)}>
                    <Icon size={19} aria-hidden="true" /> {question} <ArrowUpRight size={15} aria-hidden="true" />
                  </button>
                ))}
              </div>
            </div>
          )}
          {room?.messages.map(message => (
            <MessageBubble key={message.ma_tin_nhan} message={message} latest={message === last}
              target={minimize ? '_blank' : undefined}>
              {message === last && !!choices.length && <div className="chat-choices">
                {choices.map(choice => (
                  <button type="button" key={choice} disabled={disabled || !!length}
                    onClick={() => void chat.send(choice)}>{choice}</button>
                ))}
              </div>}
            </MessageBubble>
          ))}
          {(sending || retry) && <div className="bubble customer">{draft}</div>}
          {retry && !sending && <p className="chat-pending">Chưa xác nhận đã gửi tin này.</p>}
          {sending && (
            <p className="chat-pending" role="status"><span aria-hidden="true" />Đang tìm câu trả lời…</p>
          )}
          {activity === 'loading' && <p role="status">Đang tải cuộc trò chuyện…</p>}
          {activity === 'clearing' && <p role="status">Đang xóa bộ nhớ…</p>}
        </div>
        {chat.notice && <p role="status">{chat.notice}</p>}
        {issue && <div className="notice chat-issue" role="alert">
          <p>{issue.message}</p>
          {issue.trace && <small>Mã tra cứu {issue.trace}</small>}
          {issue.reload && <button className="link" disabled={!!activity} onClick={() => void chat.reload()}>Tải lại</button>}
          {!room && chat.selected !== 'moi' && <button className="link" onClick={() => select('moi')}>Mở phiên mới</button>}
        </div>}
        {remaining > 0 && <small>Thử lại sau {remaining} giây.</small>}
        {session && !ready ? <p className="notice">{session.chi_doc
          ? 'Phiên này chỉ cho phép đọc lịch sử. Hãy mở cuộc trò chuyện mới.'
          : 'Trợ lý tự động đang tạm dừng trong phiên hỗ trợ.'}</p> : <>
          {retry ? <div className="actions chat-prompts">
            <small>{retry.xac_nhan_cong_khai ? 'Thử lại cùng câu hỏi công khai.' : 'Thử lại cùng mã để tránh trùng tin.'}</small>
            <button className="link" disabled={!!activity} onClick={() => chat.edit(draft)}>Sửa tin</button>
          </div> : <label className="chat-consent">
            <input type="checkbox" checked={chat.consent} disabled={disabled} onChange={e => chat.setConsent(e.target.checked)} />
            <span>Cho phép gửi câu hỏi công khai này tới Gemini nếu cần. VELO7 tự tra tài liệu khi bạn để trống.</span>
          </label>}
          <form className="compose" onSubmit={async event => {
            event.preventDefault()
            const field = event.currentTarget.querySelector('input')
            const typing = document.activeElement === field
            await chat.send()
            // Chỉ trả con trỏ khi Enter đã làm ô đang nhập mất focus trong lúc chờ.
            if (typing) requestAnimationFrame(() => {
              if (document.activeElement === document.body) field?.focus({ preventScroll: true })
            })
          }}>
            <input value={sending ? '' : draft} disabled={locked} readOnly={!!retry} onChange={e => chat.edit(e.target.value)}
              autoComplete="off" aria-label="Tin nhắn" enterKeyHint="send" placeholder="Hỏi VELO7 về xe đạp…" />
            <button disabled={disabled || !length || length > 1000} className="primary" aria-label={retry ? 'Gửi lại' : 'Gửi'}>
              {retry ? <RefreshCw size={19} /> : <Send size={19} />}
            </button>
          </form>
          <small role={length > 1000 ? 'alert' : undefined}>{length > 900 ? length + '/1.000 ký tự' :
            'Tin nhắn được lưu. Tránh nhập mật khẩu, OTP hoặc thông tin thẻ.'}</small>
        </>}
      </section>
      {confirm === chat.selected && session && <Modal title="Xóa bộ nhớ tư vấn?" onClose={() => setConfirm(null)}>
        <p>Trợ lý sẽ quên nhu cầu và các xe đang xem trong phiên này. Lịch sử tin nhắn vẫn được giữ lại.</p>
        <div className="actions">
          <button className="secondary" onClick={() => setConfirm(null)}>Hủy</button>
          <button className="primary" disabled={disabled} onClick={() => { setConfirm(null); void chat.forget() }}>Xác nhận xóa</button>
        </div>
      </Modal>}
    </>
  )
}
