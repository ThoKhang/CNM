import { useState } from 'react'
import { Link } from 'react-router'
import { Eye, EyeOff } from 'lucide-react'
import type { RecoveryFeedback } from './passwordRecovery'
import type { ResetPasswordPayload } from './types'

type FieldProps = {
  name: keyof ResetPasswordPayload
  label: string
  initial?: string
  errors?: string[]
  busy: boolean
}

export function RecoveryField({ name, label, initial, errors, busy }: FieldProps) {
  const [visible, setVisible] = useState(false)
  const password = name === 'mat_khau' || name === 'mat_khau_confirmation'
  const error = errors?.join(' ')
  const input = (
    <input id={name} name={name} defaultValue={initial} required readOnly={busy}
      type={password && !visible ? 'password' : name === 'email' ? 'email' : 'text'}
      autoComplete={password ? 'new-password' : name === 'email' ? 'email' : 'off'}
      minLength={password ? 8 : undefined} spellCheck={false} autoCapitalize="none"
      aria-invalid={!!error} aria-describedby={error ? name + '-error' : undefined} />
  )
  return (
    <div className="field">
      <label htmlFor={name}>{label}</label>
      {password ? (
        <div className="password">
          {input}
          <button type="button" className="icon-button" onClick={() => setVisible(!visible)}
            aria-label={(visible ? 'Ẩn ' : 'Hiện ') + label.toLowerCase()}>
            {visible ? <EyeOff size={19} /> : <Eye size={19} />}
          </button>
        </div>
      ) : input}
      {error && <span className="field-error" role="alert" id={name + '-error'}>{error}</span>}
    </div>
  )
}

export function RecoveryAlert({ feedback }: { feedback: RecoveryFeedback }) {
  if (!feedback.message) return null
  return (
    <div className="form-error" role="alert">
      {feedback.message}
      {feedback.requestId && <div>Mã tra cứu: {feedback.requestId}</div>}
      {feedback.invalidToken && (
        <Link className="link" to="/quen-mat-khau">Yêu cầu liên kết mới</Link>
      )}
    </div>
  )
}
