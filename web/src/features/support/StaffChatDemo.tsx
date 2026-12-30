import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router'
import { Headset, Send } from 'lucide-react'
import { useDemo } from '../../demo'
import { Empty, SearchBox } from '../../components/UI'
import { BikeImage } from '../catalog/ShopPanels'
import { bikes, formatPrice, normalize, spec } from '../catalog/sample'
import './support.css'

// Chỉ A13 dùng dữ liệu mẫu trong khi chờ API tiếp quản của nhân viên.
export function StaffChatDemo() {
  const { threads, setThreads } = useDemo()
  const [params, set] = useSearchParams()
  const [q, search] = useState('')
  const [draft, write] = useState('')
  const thread = threads.find(t => String(t.id) === params.get('phien')) ?? threads[0]
  const waiting = thread.staff || params.has('nhan-vien')
  const history = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = history.current
    if (el) el.scrollTop = el.scrollHeight
  }, [thread])
  function change(staff: boolean, text?: string) {
    set({ phien: String(thread.id) })
    setThreads(threads.map(t => t === thread ? {
      ...t, staff, messages: text ? [...t.messages, { from: 'staff', text }] : t.messages,
    } : t))
    write('')
  }
  const list = threads.filter(t => normalize('Minh An ' + t.title).includes(normalize(q)))
  return (
    <div className="chat-grid">
      <aside className="panel">
        <h3>Hàng chờ tư vấn</h3>
        <SearchBox value={q} onChange={search} placeholder="Tìm theo khách hàng" />
        <div className="threads">
          {list.map(t => (
            <button key={t.id} className={thread.id === t.id ? 'active' : ''} onClick={() => {
              set({ phien: String(t.id) })
              write('')
            }}>
              <strong>Minh An · #TV-{t.id}</strong><span>{t.title}</span>
            </button>
          ))}
          {!list.length && <Empty>Không có kết quả.</Empty>}
        </div>
      </aside>
      <section className="panel chat-room">
        <div className="row chat-header">
          <h3 className="actions"><Headset /> Minh An</h3>
          <button className="secondary" onClick={() => change(!waiting)}>
            {waiting ? 'Kết thúc hỗ trợ' : 'Tiếp nhận phiên'}
          </button>
        </div>
        <small>Hội thoại mô phỏng · Tin nhắn không gửi cho khách.</small>
        <div className="messages" ref={history} aria-live="polite">
          {thread.messages.map((m, i) => {
            const bike = bikes.find(b => b.id === m.product)
            return <div className={'bubble ' + m.from} key={i}>
              {m.from === 'staff' && <h4>Nhân viên</h4>}<p>{m.text}</p>
              {bike && <div className="list-item chat-product">
                <BikeImage bike={bike} />
                <span><strong>{bike.name}</strong>{spec(bike, bike.variants[0].size)}</span>
                <b>{formatPrice(bike.variants[0].price)}</b>
              </div>}
            </div>
          })}
        </div>
        {waiting ? (
          <form className="compose" onSubmit={event => {
            event.preventDefault()
            if (draft.trim()) change(true, draft.trim())
          }}>
            <input value={draft} onChange={e => write(e.target.value)} aria-label="Tin nhắn" placeholder="Nhập tin nhắn…" />
            <button disabled={!draft.trim()} className="primary" aria-label="Gửi"><Send size={19} /></button>
          </form>
        ) : <button className="primary" onClick={() => change(true)}>Tiếp nhận để trả lời</button>}
      </section>
    </div>
  )
}
