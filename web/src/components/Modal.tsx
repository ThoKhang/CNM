import { useEffect, useRef, type ReactNode } from 'react'
import { X } from 'lucide-react'

type Props = { title: string; onClose: () => void; children: ReactNode; busy?: boolean }

export function Modal({ title, onClose, children, busy = false }: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    dialog.querySelector<HTMLElement>('input, textarea, select')?.focus()
    return () => dialog.close()
  }, [])

  return (
    <dialog ref={ref} aria-labelledby="modal-title" onCancel={event => busy ? event.preventDefault() : onClose()}
      onClick={event => { if (!busy && event.target === event.currentTarget) onClose() }}>
      <div className="modal-body">
        <div className="row">
          <h2 id="modal-title">{title}</h2>
          <button className="icon-button" aria-label="Đóng" disabled={busy} onClick={onClose}><X /></button>
        </div>
        {children}
      </div>
    </dialog>
  )
}
