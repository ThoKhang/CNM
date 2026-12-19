import { createContext, useContext, useLayoutEffect, useState, type MouseEvent, type ReactNode } from 'react'
import { useMatch } from 'react-router'
import { Moon, Sun } from 'lucide-react'
import { listenForTheme, readTheme, saveTheme, type Theme } from '../theme'

const ThemeContext = createContext<{ theme: Theme; toggle: () => void } | null>(null)

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState(() => readTheme(window))
  const admin = !!useMatch('/admin/*')

  useLayoutEffect(() => listenForTheme(window, setTheme), [])
  useLayoutEffect(() => {
    document.documentElement.dataset.theme = admin ? 'light' : theme
  }, [admin, theme])

  function toggle() {
    const next = theme === 'light' ? 'dark' : 'light'
    setTheme(next)
    saveTheme(window, next)
  }

  return <ThemeContext.Provider value={{ theme, toggle }}>{children}</ThemeContext.Provider>
}

export function ThemeToggle() {
  const context = useContext(ThemeContext)
  if (!context) throw Error('Thiếu ThemeProvider')
  const { theme, toggle } = context
  const dark = theme === 'dark'
  const label = dark ? 'Chuyển sang chế độ sáng' : 'Chuyển sang chế độ tối'
  const Icon = dark ? Sun : Moon

  function switchTheme(event: MouseEvent<HTMLButtonElement>) {
    toggle()
    // Only animate an explicit action, never the initial render or a route change.
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      event.currentTarget.animate(
        [
          { opacity: 0.35, transform: 'rotate(-55deg)' },
          { opacity: 1, transform: 'rotate(0)' },
        ],
        { duration: 240, easing: 'ease-out' },
      )
    }
  }

  return (
    <button type="button" className="icon-button theme-toggle" title={label} aria-label={label} onClick={switchTheme}>
      <Icon size={22} aria-hidden="true" />
    </button>
  )
}
