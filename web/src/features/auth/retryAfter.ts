export function retryDeadline(now: number, retryAfter: number | null = null) {
  return now + (retryAfter ?? 60) * 1000
}

export function secondsRemaining(deadline: number, now: number) {
  return Math.max(0, Math.ceil((deadline - now) / 1000))
}
