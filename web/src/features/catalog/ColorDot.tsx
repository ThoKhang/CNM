import { colorSwatch } from './colorSwatch'

export function ColorDot({ name }: { name: string }) {
  const background = colorSwatch(name)
  return background ? <span className="color-dot" aria-hidden="true" style={{ background }} /> : null
}
