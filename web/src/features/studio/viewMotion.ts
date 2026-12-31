export const viewFov = 26
export const centerHeight = 492
// A low viewing angle keeps the near tyre inside the frame even on the longest bike.
export const scrollPitch = 0.07

export function frameDistance(aspect: number) {
  return Math.max(1370, 2080 / aspect) / (2 * Math.tan((viewFov * Math.PI) / 360))
}

// Sweep from one three-quarter view to the other. Slow down near the full profile.
export function scrollYaw(top: number, height: number, viewport: number) {
  if (height <= 0 || viewport <= 0) return 0
  const offset = (viewport * 0.55 - (top + height / 2)) / (viewport * 0.36 + height * 0.18)
  const t = Math.max(-1, Math.min(1, offset))
  return t * (0.75 + 0.25 * t * t) * 1.18
}

// Exponential smoothing keeps the same response at different frame rates.
export function followYaw(current: number, target: number, seconds: number) {
  const delta = Math.atan2(Math.sin(target - current), Math.cos(target - current))
  if (Math.abs(delta) < 0.001) return target
  return current + delta * (1 - Math.exp(-14 * seconds))
}
