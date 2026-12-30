import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { ArrowUpRight, Eraser, History as HistoryIcon, MessageCircle, Plus, RefreshCw, Send, Sparkles } from 'lucide-react'
import { Account } from '../account/Account'
import { useAuth } from '../auth/useAuth'
import { Modal } from '../../components/Modal'
import { SearchBox } from '../../components/UI'
import { criteria, money, sessionTitle, type ChatMessage, type ChatSession } from './conversation'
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

function MessageBubble({ message }: { message: ChatMessage }) {
  const customer = message.nguoi_gui === 'nguoi_dung'
  return (
    <article className={'bubble ' + (customer ? 'customer' : 'bot')}>
      {message.nguoi_gui === 'quan_tri_vien' && <strong>Nhân viên</strong>}
      <p>{message.noi_dung}</p>
      {message.san_pham?.map((card, index) => (
        <Link key={card.ma_bien_the} className="chat-product chat-sku"
          to={'/san-pham/' + encodeURIComponent(card.duong_dan_tinh) + '?ma_bien_the=' + encodeURIComponent(card.ma_bien_the)}>
          <strong>{message.vi_tri_tham_chieu?.[index] ?? index + 1}. {card.ten_san_pham}</strong>
          <b>{money(card.gia_ban)}</b>
          <small>{[card.ma_sku, card.mau_sac, card.kich_thuoc_khung, card.con_hang ? 'Còn hàng' : 'Hết hàng',
            card.minh_hoa && 'Minh họa'].filter(Boolean).join(' · ')}</small>
          {!!card.khung_tham_khao?.length && <small>Cỡ tham khảo {card.khung_tham_khao.join(' hoặc ')}</small>}
          {card.xep_hang?.can_cu_muc_dich === 'danh_muc' && <small>Gợi ý theo dòng xe</small>}
          {!!card.xep_hang?.ly_do.length && <small>{card.xep_hang.ly_do.join(' · ')}</small>}
          {!!card.xep_hang?.uu_tien_chua_dat.length && <small>Chưa đáp ứng {card.xep_hang.uu_tien_chua_dat.join(', ')}</small>}
        </Link>
      ))}
      {message.nguon?.map(source => (
        <small className="chat-source" key={source.ma_doan}>
          {source.nhan ? '[' + source.nhan + '] ' : 'Nguồn · '}{source.tieu_de}
        </small>
      ))}
    </article>
  )
}

function useWait({ from, until }: { from: number; until: number }) {
  const [now, setNow] = useState(0)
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
  const chat = useChat()
  const { activity, room, draft, issue, retry, locked } = chat
  const [params] = useSearchParams()
  const [historyOpen, setHistoryOpen] = useState(params.has('lich-su'))
  const [confirm, setConfirm] = useState<string | null>(null)
  const history = useRef<HTMLDivElement>(null)
  const remaining = useWait(chat.wait)
  const disabled = locked || remaining > 0
  const session = room?.session
  const summary = session && criteria(session)
  const ready = session?.che_do === 'bot' && !session.chi_doc
  const length = [...draft.trim()].length
  function select(id: string) {
    setHistoryOpen(false)
    setConfirm(null)
    if (id === 'moi' && chat.selected === 'moi' && !activity) chat.edit('')
    chat.select(id)
  }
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
    <div className="chat-grid container">
      <div className="chat-tools">
        <button aria-expanded={historyOpen} aria-controls="chat-history" onClick={() => setHistoryOpen(!historyOpen)}>
          <HistoryIcon size={18} /> {historyOpen ? 'Ẩn lịch sử' : 'Lịch sử'}
        </button>
        <button onClick={() => select('moi')}><Plus size={18} /> Trò chuyện mới</button>
      </div>
      <Sidebar selected={chat.selected} select={select} />
      <section className="panel chat-room" aria-label="Trợ lý VELO7">
        <div className="row chat-header">
          <h3 className="actions"><Sparkles color="var(--accent)" />Trợ lý VELO7</h3>
          {session && <div className="actions">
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
          {!room?.messages.length && !locked && (
            <div className="welcome">
              <h2 className="display">Chọn xe cùng VELO7</h2>
              <p>Bạn thường đi đường nào và muốn chi bao nhiêu cho xe?</p>
              <div className="suggestions">
                {['Đi học dưới 7 triệu', 'Xe địa hình', 'Đi làm dưới 10 triệu'].map(question => (
                  <button key={question} className="secondary" disabled={disabled || !!retry} onClick={() => void chat.send(question)}>
                    {question} <ArrowUpRight size={15} />
                  </button>
                ))}
              </div>
            </div>
          )}
          {room?.messages.map(message => <MessageBubble key={message.ma_tin_nhan} message={message} />)}
          {activity === 'sending' && <p role="status">Đang tìm câu trả lời…</p>}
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
            <span>Tra kho tri thức cho câu này. Nếu được bật, Gemini có thể nhận câu hỏi công khai.</span>
          </label>}
          <form className="compose" onSubmit={event => { event.preventDefault(); void chat.send() }}>
            <input value={draft} disabled={locked} readOnly={!!retry} onChange={e => chat.edit(e.target.value)}
              autoComplete="off" aria-label="Tin nhắn" placeholder="Nhập tin nhắn…" />
            <button disabled={disabled || !length || length > 1000} className="primary" aria-label={retry ? 'Gửi lại' : 'Gửi'}>
              {retry ? <RefreshCw size={19} /> : <Send size={19} />}
            </button>
          </form>
          <small role={length > 1000 ? 'alert' : undefined}>{length > 900 ? length + '/1.000 ký tự' :
            'Tin nhắn được lưu trong lịch sử. Tránh nhập mật khẩu, OTP hoặc thông tin thẻ.'}</small>
        </>}
      </section>
      {confirm === chat.selected && session && <Modal title="Xóa bộ nhớ tư vấn?" onClose={() => setConfirm(null)}>
        <p>Trợ lý sẽ quên nhu cầu và các xe đang xem trong phiên này. Lịch sử tin nhắn vẫn được giữ lại.</p>
        <div className="actions">
          <button className="secondary" onClick={() => setConfirm(null)}>Hủy</button>
          <button className="primary" disabled={disabled} onClick={() => { setConfirm(null); void chat.forget() }}>Xác nhận xóa</button>
        </div>
      </Modal>}
    </div>
  )
}
