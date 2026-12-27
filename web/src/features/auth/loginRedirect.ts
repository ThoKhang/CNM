import type { AuthUser } from './types'

export function loginRedirect({ pathname, search }: { pathname: string; search: string }) {
  const from = pathname + search
  return {
    to: '/dang-nhap?returnTo=' + encodeURIComponent(from),
    state: { from },
  }
}

export function shopLoginLink(location: { pathname: string; search: string }) {
  return location.pathname.startsWith('/san-pham/') || location.pathname === '/gio-hang'
    ? loginRedirect(location)
    : { to: '/dang-nhap' }
}

function internalTarget(value: unknown) {
  if (typeof value !== 'string' || !value.startsWith('/') || value.includes('\\')) return
  if (Array.from(value).some(char => char.charCodeAt(0) < 32)) return
  try {
    const url = new URL(value, window.location.origin)
    const path = decodeURIComponent(url.pathname)
    if (value.startsWith('//') || url.origin !== window.location.origin ||
        /^\/[\\/]/.test(path) || /^\/(admin\/)?dang-nhap\/*$/i.test(path)) return
    return url.pathname + url.search + url.hash
  } catch {
    return
  }
}

export function returnTarget(from: unknown, search: string) {
  return internalTarget(from) ?? internalTarget(new URLSearchParams(search).get('returnTo'))
}

export function loginTarget(role: AuthUser['vai_tro'], from: unknown, search: string) {
  return returnTarget(from, search) ?? (role === 'admin' ? '/admin' : '/')
}
