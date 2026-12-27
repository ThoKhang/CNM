import { useEffect, useRef, useState } from 'react'
import { retryDeadline, secondsRemaining } from './retryAfter'

export function useRetryAfter(initialDeadline = 0) {
  const deadline = useRef(initialDeadline)
  const [seconds, setSeconds] = useState(() => secondsRemaining(initialDeadline, Date.now()))

  const running = seconds > 0
  useEffect(() => {
    if (!running) return
    const timer = window.setInterval(() => {
      setSeconds(secondsRemaining(deadline.current, Date.now()))
    }, 1000)
    return () => window.clearInterval(timer)
  }, [running])

  function startCountdown(retryAfter: number | null) {
    const now = Date.now()
    deadline.current = retryDeadline(now, retryAfter)
    setSeconds(secondsRemaining(deadline.current, now))
    return deadline.current
  }

  return { seconds, startCountdown }
}
