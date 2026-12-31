import { useEffect, useRef, useState } from 'react'
import { MessageCircleMore, Minus } from 'lucide-react'
import { useAuth } from '../auth/useAuth'
import { ChatPanel } from './Chat'
import { useChat } from './useChat'
import './home-chat.css'

const phone = '(max-width: 600px)'

export function HomeChat() {
  const { isAdmin, isCheckingSession, sessionCheckFailed, isLoggingOut } = useAuth()
  if (isCheckingSession || sessionCheckFailed || isLoggingOut) return null
  return <FloatingChat admin={isAdmin} />
}

function showPanel(dialog: HTMLDialogElement) {
  // Trên điện thoại, giữ thao tác cuộn và bàn phím trong hộp thoại.
  if (window.matchMedia(phone).matches) dialog.showModal()
  else dialog.show()
}

function FloatingChat({ admin }: { admin: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const launcher = useRef<HTMLButtonElement>(null)
  const [mode, setMode] = useState<'closed' | 'open' | 'waiting'>('closed')
  // Giữ cuộc trò chuyện khi thu nhỏ hoặc chuyển giữa các trang cửa hàng.
  const [closing, setClosing] = useState(false)
  const [selected, select] = useState('moi')
  const chat = useChat(selected, select)
  const open = mode === 'open'
  const update = mode === 'waiting' && !chat.activity
    ? chat.issue ? 'Cần kiểm tra tin nhắn' : 'Có phản hồi mới'
    : ''

  function minimize() {
    if (closing) return
    setMode(chat.activity === 'sending' ? 'waiting' : 'closed')
    setClosing(true)
  }

  const visible = open || closing
  useEffect(() => {
    if (!closing) return
    const panel = dialog.current!
    let active = true
    const finish = () => {
      if (!active) return
      panel.close()
      setClosing(false)
      launcher.current?.focus({ preventScroll: true })
    }
    // Chỉ chờ hiệu ứng đóng, bỏ qua hoạt ảnh chờ phản hồi của trợ lý.
    const exit = panel.getAnimations().find(a => 'animationName' in a && a.animationName === 'velo-chat-out')
    if (exit) void exit.finished.then(finish, finish)
    else finish()
    return () => { active = false }
  }, [closing])

  useEffect(() => {
    if (!visible) return
    const panel = dialog.current!
    const narrow = window.matchMedia(phone)
    if (!narrow.matches) panel.querySelector<HTMLInputElement>('form input')?.focus({ preventScroll: true })
    // Một số bàn phím ảo thu nhỏ vùng nhìn thấy nhưng không đổi 100dvh.
    const viewport = window.visualViewport
    function fitKeyboard() {
      if (!viewport || viewport.scale !== 1) return
      panel.style.setProperty('--chat-height', viewport.height + 'px')
      panel.style.setProperty('--chat-bottom', Math.max(0, innerHeight - viewport.offsetTop - viewport.height) + 'px')
    }
    function resize() {
      panel.close()
      showPanel(panel)
      fitKeyboard()
    }
    fitKeyboard()
    narrow.addEventListener('change', resize)
    viewport?.addEventListener('resize', fitKeyboard)
    viewport?.addEventListener('scroll', fitKeyboard)
    return () => {
      narrow.removeEventListener('change', resize)
      viewport?.removeEventListener('resize', fitKeyboard)
      viewport?.removeEventListener('scroll', fitKeyboard)
    }
  }, [visible])

  return (
    <>
      <dialog id="home-chat" className="home-chat" ref={dialog} aria-label="Tư vấn xe cùng VELO7"
        data-closing={closing || undefined}
        closedby="closerequest" onCancel={event => {
          if (event.target !== event.currentTarget) return
          event.preventDefault()
          minimize()
        }}
        onClick={e => { if (e.target === e.currentTarget) minimize() }}>
        {visible && <div className="chat-grid container" inert={closing}>
          {admin ? <section className="chat-admin-note">
            <div className="row"><h3>Hỏi VELO7</h3>
              <button className="icon-button" onClick={minimize} aria-label="Thu nhỏ trò chuyện"><Minus /></button>
            </div>
            <p>Trợ lý tư vấn dành cho khách mua hàng. Để thử chat khi đang quản trị, mở trang cửa hàng trong cửa sổ riêng tư.</p>
          </section> : <ChatPanel chat={chat} select={select} minimize={minimize} />}
        </div>}
      </dialog>
      <button ref={launcher} className="chat-launcher" type="button" aria-haspopup="dialog"
        aria-controls="home-chat" aria-expanded={open} aria-label="Mở trò chuyện với VELO7"
        title={update || 'Tư vấn xe cùng VELO7'} onClick={() => { showPanel(dialog.current!); setMode('open') }}>
        <MessageCircleMore size={26} aria-hidden="true" />
        <span>{update || 'Hỏi VELO7'}</span>
        {update && <i aria-hidden="true" />}
      </button>
      <span className="sr-only" role="status">{update}</span>
    </>
  )
}
