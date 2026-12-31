import { useLayoutEffect } from 'react'

const easing = 'cubic-bezier(.22,.76,.24,1)'
const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
export const scrollBehavior = (): ScrollBehavior => (reducedMotion() ? 'instant' : 'smooth')

// A model change inside the showroom should keep the viewer in place.
export function useStoreMotion(pathname: string) {
  const page = pathname.startsWith('/xe-3d/') ? '/xe-3d' : pathname
  useLayoutEffect(() => {
    window.scrollTo(0, 0)
    const main = document.querySelector('.shop-header + main')
    if (!main || reducedMotion()) return

    // The home cover has its own entrance. Never hide content while awaiting observation.
    const entrance =
      page === '/'
        ? undefined
        : main.animate(
            [
              { opacity: 0.25, translate: '0 16px' },
              { opacity: 1, translate: '0 0' },
            ],
            { duration: 440, easing },
          )
    // Trang chủ tự đăng ký sau khi danh mục từ API đã được gắn vào DOM.
    const stop = page === '/' ? undefined : observeReveals(main)
    return () => {
      stop?.()
      entrance?.cancel()
    }
  }, [page])
}

export function observeReveals(main: Element) {
  if (reducedMotion()) return
  const observer = new IntersectionObserver((entries) => {
    let delay = 0
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) continue
      observer.unobserve(target)
      if (reducedMotion()) continue
      target.animate(
        [
          { opacity: 0.1, translate: '0 36px' },
          { opacity: 1, translate: '0 0' },
        ],
        { duration: 740, easing, delay, fill: 'backwards' },
      )
      delay = Math.min(delay + 80, 160)
    }
  })
  main.querySelectorAll('[data-reveal], .highlight-rail .product-card').forEach((element) => {
    if (element.getBoundingClientRect().top >= window.innerHeight) observer.observe(element)
  })
  return () => observer.disconnect()
}
