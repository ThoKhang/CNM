import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import {
  ArrowUpRight,
  Headset,
  History as HistoryIcon,
  MessageCircle,
  Plus,
  Send,
  Sparkles,
} from 'lucide-react'
import { useDemo, type Message, type Thread } from '../../demo'
import { Account } from '../account/Account'
import { SearchBox, Empty } from '../../components/UI'
import { BikeImage } from '../catalog/ShopPanels'
import { bikes, normalize, formatPrice, spec } from '../catalog/sample'
import './support.css'

export function History() {
  const { threads } = useDemo()
  return (
    <Account
      title="Lịch sử tư vấn"
      action={
        <Link className="primary" to="/tu-van?phien=moi">
          <Plus size={18} />
          Trò chuyện mới
        </Link>
      }
    >
      {threads.map((t) => (
        <Link key={t.id} className="panel" to={'/tu-van?phien=' + t.id}>
          <div className="row">
            <div className="actions">
              <MessageCircle color="var(--accent)" />
              <strong>{t.title}</strong>
            </div>
            <ArrowUpRight />
          </div>
          <p className="muted preview-text">{t.messages.at(-1)?.text}</p>
        </Link>
      ))}
    </Account>
  )
}
// Kịch bản cục bộ để xem các kiểu tin nhắn. Không gửi nội dung đến dịch vụ AI.
function example(text: string): Message {
  const q = normalize(text)
  if (q.includes('don hang'))
    return { from: 'bot', text: 'Bạn có thể kiểm tra trạng thái từng đơn ở mục Đơn hàng.' }
  if (q.includes('khung') || q.includes('cao') || q.includes('cm'))
    return {
      from: 'bot',
      text: 'Cỡ khung tùy theo từng mẫu xe. Bạn cho mình biết chiều cao và mẫu xe đang xem nhé. Nhân viên sẽ hỗ trợ kiểm tra bảng cỡ.',
    }
  const product =
    q.includes('phu kien') || q.includes('mu ')
      ? bikes[5]
      : q.includes('dia hinh')
        ? bikes[2]
        : q.includes('dua')
          ? bikes[3]
          : bikes[0]
  return {
    from: 'bot',
    text:
      'Bạn có thể tham khảo ' +
      product.name +
      ' giá ' +
      formatPrice(product.variants[0].price) +
      ' [S1].' +
      (product.wheel ? '\nBạn cao bao nhiêu để mình kiểm tra cỡ khung phù hợp?' : ''),
    product: product.id,
  }
}
function MessageBubble({ m }: { m: Message }) {
  const bike = bikes.find((b) => b.id === m.product)
  return (
    <div className={'bubble ' + m.from}>
      {m.from === 'staff' && <h4>Nhân viên</h4>}
      <p>{m.text}</p>
      {bike && (
        <Link className="list-item chat-product" to={'/san-pham/' + bike.id}>
          <BikeImage bike={bike} />
          <span>
            <strong>{bike.name}</strong>
            {spec(bike, bike.variants[0].size)}　·　Còn {bike.variants[0].stock}
            <span className="link">[S1]　Xem sản phẩm →</span>
          </span>
          <b>{formatPrice(bike.variants[0].price)}</b>
        </Link>
      )}
    </div>
  )
}
export function Chat({ staff = false }: { staff?: boolean }) {
  const { threads, setThreads } = useDemo()
  const [params, set] = useSearchParams()
  const [q, search] = useState('')
  const [draft, write] = useState('')
  const [historyOpen, setHistoryOpen] = useState(false)
  const id = params.get('phien')
  const fresh = id === 'moi' && !staff
  const thread = threads.find((t) => String(t.id) === id) || threads[0]
  const waiting = (thread.staff || params.has('nhan-vien')) && !fresh
  const history = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = history.current
    if (el) el.scrollTop = el.scrollHeight
  }, [thread, fresh])
  function change(t: Thread) {
    setThreads(threads.map((x) => (x.id === t.id ? t : x)))
  }
  function switchThread(next: string) {
    set({ phien: next })
    setHistoryOpen(false)
    write('')
  }
  function send(s: string) {
    if (!s.trim()) return
    const msg: Message = { text: s.trim(), from: staff ? 'staff' : 'customer' }
    const next: Thread = fresh
      ? { id: Date.now(), title: msg.text.slice(0, 42), messages: [], staff: false }
      : thread
    const updated = {
      ...next,
      staff: waiting,
      messages: [...next.messages, msg, ...(staff || waiting ? [] : [example(s)])],
    }
    if (fresh) {
      setThreads([updated, ...threads])
      switchThread(String(next.id))
    } else change(updated)
    write('')
  }
  const list = threads.filter((t) =>
    normalize((staff ? 'Minh An ' : '') + t.title).includes(normalize(q)),
  )
  return (
    <div className={'chat-grid ' + (staff ? '' : 'container')}>
      {!staff && (
        <div className="chat-tools">
          <button
            aria-expanded={historyOpen}
            aria-controls="chat-history"
            onClick={() => setHistoryOpen(!historyOpen)}
          >
            <HistoryIcon size={18} />
            {historyOpen ? 'Ẩn lịch sử' : 'Lịch sử'}
          </button>
          <button onClick={() => switchThread('moi')}>
            <Plus size={18} />
            Trò chuyện mới
          </button>
        </div>
      )}
      <aside className="panel" id="chat-history">
        <h3>{staff ? 'Hàng chờ tư vấn' : 'Cuộc trò chuyện'}</h3>
        <SearchBox
          value={q}
          onChange={search}
          placeholder={staff ? 'Tìm theo khách hàng' : 'Tìm cuộc trò chuyện'}
        />
        <div className="threads">
          {list.map((t) => (
            <button
              key={t.id}
              className={!fresh && thread.id === t.id ? 'active' : ''}
              onClick={() => switchThread(String(t.id))}
            >
              <strong>{staff ? 'Minh An · #TV-' + t.id : t.title}</strong>
              <span>{staff ? t.title : t.messages.at(-1)?.text}</span>
            </button>
          ))}
          {!list.length && <Empty>Không có kết quả.</Empty>}
        </div>
        {!staff && (
          <>
            <button className="primary" onClick={() => switchThread('moi')}>
              <Plus size={18} />
              Trò chuyện mới
            </button>
            <Link to="/tai-khoan/tu-van" className="link">
              Lịch sử tư vấn →
            </Link>
          </>
        )}
      </aside>
      <section className="panel chat-room">
        <div className="row chat-header">
          <h3 className="actions">
            {waiting ? <Headset /> : <Sparkles color="var(--accent)" />}
            {staff ? 'Minh An' : waiting ? 'Hỗ trợ trực tiếp' : 'Trợ lý VELO7'}
          </h3>
          {!fresh && (
            <button
              className="secondary"
              onClick={() => {
                if (params.has('nhan-vien')) set({ phien: String(thread.id) })
                change({ ...thread, staff: !waiting })
              }}
            >
              <Headset size={17} />
              {staff
                ? waiting
                  ? 'Kết thúc hỗ trợ'
                  : 'Tiếp nhận phiên'
                : waiting
                  ? 'Trở lại với AI'
                  : 'Gặp nhân viên'}
            </button>
          )}
        </div>
        <hr />
        <div className="messages" ref={history} aria-live="polite">
          {fresh ? (
            <div className="welcome">
              <h2 className="display">Chọn xe cùng VELO7</h2>
              <p>Bạn thường đi đường nào và muốn chi bao nhiêu cho xe?</p>
              <div className="suggestions">
                {['Tìm xe đi học dưới 7 triệu', 'Chọn xe địa hình', 'Tư vấn cỡ khung'].map((question) => (
                  <button key={question} className="secondary" onClick={() => send(question)}>
                    {question} <ArrowUpRight size={15} />
                  </button>
                ))}
              </div>
            </div>
          ) : (
            thread.messages.map((m, i) => <MessageBubble key={i} m={m} />)
          )}
        </div>
        {waiting ? (
          <p className="notice">
            {staff
              ? 'Đang hỗ trợ Minh An. Trợ lý đã tạm dừng.'
              : 'Đã chuyển cho nhân viên. Trợ lý tự động đang tạm dừng.'}
          </p>
        ) : (
          !staff &&
          !fresh && (
            <div className="actions chat-prompts">
              <button className="chip" onClick={() => send('Tư vấn cỡ khung')}>
                Tư vấn cỡ xe
              </button>
              <Link to="/don-hang" className="chip">
                Tra cứu đơn hàng
              </Link>
              <Link to="/phu-kien" className="chip">
                Xem phụ kiện
              </Link>
            </div>
          )
        )}
        {staff && !waiting ? (
          <button className="primary" onClick={() => change({ ...thread, staff: true })}>
            Tiếp nhận để trả lời
          </button>
        ) : (
          <form
            className="compose"
            onSubmit={(e) => {
              e.preventDefault()
              send(draft)
            }}
          >
            <input
              value={draft}
              onChange={(e) => write(e.target.value)}
              aria-label="Tin nhắn"
              placeholder="Nhập tin nhắn…"
            />
            <button disabled={!draft.trim()} className="primary" aria-label="Gửi">
              <Send size={19} />
            </button>
          </form>
        )}
        <small>Hội thoại mẫu · Tin nhắn chỉ hiển thị trong phiên này.</small>
      </section>
    </div>
  )
}
