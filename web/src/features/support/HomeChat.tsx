import { useEffect, useRef, useState } from 'react'
import { MessageCircleMore } from 'lucide-react'
import { useAuth } from '../auth/useAuth'
import { ChatPanel } from './Chat'
import { useChat } from './useChat'
import './home-chat.css'

const phone = '(max-width: 600px)'

export function HomeChat() {
  const { isAdmin, isCheckingSession, sessionCheckFailed, isLoggingOut } = useAuth()
  if (isAdmin || isCheckingSession || sessionCheckFailed || isLoggingOut) return null
  return <FloatingChat />
}

function showPanel(dialog: HTMLDialogElement) {
  // Trên điện thoại, giữ thao tác cuộn và bàn phím trong hộp thoại.
  if (window.matchMedia(phone).matches) dialog.showModal()
  else dialog.show()
}

function FloatingChat() {
  const dialog = useRef<HTMLDialogElement>(null)
  const launcher = useRef<HTMLButtonElement>(null)
  const [mode, setMode] = useState<'closed' | 'open' | 'waiting'>('closed')
  // Thu nhỏ chỉ tháo giao diện. Phiên, bản nháp và yêu cầu đang gửi thuộc về trang chủ.
  const [selected, select] = useState('moi')
  const chat = useChat(selected, select)
  const open = mode === 'open'
  const update = mode === 'waiting' && !chat.activity
    ? chat.issue ? 'Cần kiểm tra tin nhắn' : 'Có phản hồi mới'
    : ''

  function minimize() {
    dialog.current?.close()
    setMode(chat.activity === 'sending' ? 'waiting' : 'closed')
    launcher.current?.focus({ preventScroll: true })
  }

  useEffect(() => {
    if (!open) return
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
  }, [open])

  return (
    <>
      <dialog id="home-chat" className="home-chat" ref={dialog} aria-label="Tư vấn xe cùng VELO7"
        closedby="closerequest" onCancel={event => {
          if (event.target !== event.currentTarget) return
          event.preventDefault()
          minimize()
        }}
        onClick={e => { if (e.target === e.currentTarget) minimize() }}>
        {open && <div className="chat-grid container">
          <ChatPanel chat={chat} select={select} minimize={minimize} />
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
