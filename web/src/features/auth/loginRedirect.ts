export function loginRedirect({ pathname, search }: { pathname: string; search: string }) {
  const from = pathname + search
  return {
    to: '/dang-nhap?returnTo=' + encodeURIComponent(from),
    state: { from },
  }
}
