import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import { listenForTheme, readTheme, saveTheme, themeKey } from '../src/theme.ts'

function browserWith(value) {
  const browser = new EventTarget()
  const values = new Map([[themeKey, value]])
  browser.localStorage = {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, next) => values.set(key, next),
  }
  return browser
}

test('Mặc định sáng và bỏ qua giá trị không hợp lệ', () => {
  for (const value of [null, '', 'DARK', 'system', 'light']) {
    assert.equal(readTheme(browserWith(value)), 'light')
  }
})

test('Lưu và đọc lại đúng hai chế độ qua velo7-theme', () => {
  const browser = browserWith(null)
  for (const mode of ['dark', 'light']) {
    saveTheme(browser, mode)
    assert.equal(browser.localStorage.getItem('velo7-theme'), mode)
    assert.equal(readTheme(browser), mode)
  }
})

test('Trình duyệt chặn lưu trữ hoặc hết dung lượng vẫn cho phép sử dụng trang', () => {
  const browser = browserWith(null)
  browser.localStorage.setItem = () => {
    throw new Error('QuotaExceededError')
  }
  assert.doesNotThrow(() => saveTheme(browser, 'dark'))
  Object.defineProperty(browser, 'localStorage', {
    get() {
      throw new Error('SecurityError')
    },
  })
  assert.equal(readTheme(browser), 'light')
  assert.doesNotThrow(() => saveTheme(browser, 'dark'))
})

test('Đồng bộ khi tab khác đổi hoặc xóa lựa chọn, bỏ qua sự kiện không liên quan', () => {
  const browser = browserWith('dark')
  const updates = []
  const stop = listenForTheme(browser, (value) => updates.push(value))
  function storage(key, storageArea = browser.localStorage) {
    browser.dispatchEvent(Object.assign(new Event('storage'), { key, storageArea }))
  }
  storage('other')
  storage(themeKey, {})
  storage(themeKey)
  browser.localStorage.setItem(themeKey, 'invalid')
  storage(themeKey)
  browser.localStorage.setItem(themeKey, null)
  storage(null)
  stop()
  storage(themeKey)
  assert.deepEqual(updates, ['dark', 'light', 'light'])
})

test('Script trong head áp dụng đúng theme trước React và giữ Admin sáng', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8')
  const script = html.split('</head>')[0].match(/<script>([\s\S]*?)<\/script>/)[1]
  function boot(pathname, value) {
    const document = { documentElement: { dataset: { theme: 'light' } } }
    runInNewContext(script, { document, location: { pathname }, localStorage: browserWith(value).localStorage })
    return document.documentElement.dataset.theme
  }
  for (const value of [null, 'light', 'dark', 'invalid']) {
    assert.equal(boot('/xe-dap', value), readTheme(browserWith(value)))
  }
  assert.equal(boot('/admin', 'dark'), 'light')
  assert.equal(boot('/admin/dang-nhap', 'dark'), 'light')
})
