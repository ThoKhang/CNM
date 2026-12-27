import { useLocation } from 'react-router'
import { startOAuth } from './oauth'
import type { SocialProvider } from './types'

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" width="21" height="21" aria-hidden="true">
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.76h3.56c2.08-1.92 3.28-4.74 3.28-8.09Z" />
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.56-2.76c-.99.66-2.25 1.05-3.72 1.05a6.61 6.61 0 0 1-6.16-4.56H2.17v2.84A11 11 0 0 0 12 23Z" />
      <path fill="#FBBC05" d="M5.84 14.07a6.6 6.6 0 0 1 0-4.14V7.09H2.17a11 11 0 0 0 0 9.82Z" />
      <path fill="#EA4335" d="M12 5.37c1.62 0 3.07.56 4.21 1.65l3.15-3.15A10.58 10.58 0 0 0 12 1a11 11 0 0 0-9.83 6.09l3.67 2.84A6.61 6.61 0 0 1 12 5.37Z" />
    </svg>
  )
}

function FacebookIcon() {
  return (
    <svg viewBox="0 0 24 24" width="21" height="21" aria-hidden="true">
      <circle fill="#1877F2" cx="12" cy="12" r="11" />
      <path fill="white" d="M13.7 23v-8.5h2.85l.43-3.3H13.7V9.1c0-.96.27-1.62 1.65-1.62h1.76V4.53a22 22 0 0 0-2.57-.14c-2.56 0-4.31 1.57-4.31 4.44v2.37h-2.9v3.3h2.9V23Z" />
    </svg>
  )
}

export function ProviderIcon({ provider }: { provider: SocialProvider }) {
  return provider === 'google' ? <GoogleIcon /> : <FacebookIcon />
}

export function OAuthButtons({ disabled }: { disabled: boolean }) {
  const { state, search } = useLocation()
  return (
    <div className="oauth-options">
      <div className="oauth-divider muted">hoặc</div>
      {(['google', 'facebook'] as const).map(provider => (
        <button key={provider} type="button" className="secondary" disabled={disabled}
          onClick={() => startOAuth(provider, state?.from, search)}>
          <ProviderIcon provider={provider} />
          Tiếp tục với {provider === 'google' ? 'Google' : 'Facebook'}
        </button>
      ))}
    </div>
  )
}
