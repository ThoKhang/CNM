export type Theme = 'light' | 'dark'
export const themeKey = 'velo7-theme'

export function readTheme(browser: Window): Theme {
  try {
    return browser.localStorage.getItem(themeKey) === 'dark' ? 'dark' : 'light'
  } catch {
    return 'light'
  }
}

export function saveTheme(browser: Window, theme: Theme) {
  try {
    browser.localStorage.setItem(themeKey, theme)
  } catch {
    // The provider keeps the current selection for this session.
  }
}

export function listenForTheme(browser: Window, apply: (theme: Theme) => void) {
  function sync(event: StorageEvent) {
    if (event.key !== themeKey && event.key !== null) return
    try {
      if (event.storageArea === browser.localStorage) apply(readTheme(browser))
    } catch {
      // Access to the storage area was revoked.
    }
  }
  browser.addEventListener('storage', sync)
  return () => browser.removeEventListener('storage', sync)
}
