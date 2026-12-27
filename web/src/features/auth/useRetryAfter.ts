import { useEffect, useRef, useState } from 'react'

export function useRetryAfter() {
  const deadline = useRef(0)
  const [seconds, setSeconds] = useState(0)

  useEffect(() => {
    if (!seconds) return
    const timer = window.setTimeout(() => {
      setSeconds(Math.max(0, Math.ceil((deadline.current - Date.now()) / 1000)))
    }, 1000)
    return () => window.clearTimeout(timer)
  }, [seconds])

  function startCountdown(retryAfter: number | null) {
    const delay = retryAfter ?? 60
    deadline.current = Date.now() + delay * 1000
    setSeconds(delay)
  }

  return { seconds, startCountdown }
}
