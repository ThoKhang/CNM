import axios, { isAxiosError } from 'axios'

export const http = axios.create({
  baseURL: import.meta.env.VITE_API_ORIGIN || 'http://localhost:8080',
  headers: { Accept: 'application/json' },
  withCredentials: true,
  withXSRFToken: true,
  timeout: 8000,
})

let csrfReady: Promise<unknown> | undefined

function ensureCsrf() {
  csrfReady ??= http.get('/sanctum/csrf-cookie').catch((error: unknown) => {
    csrfReady = undefined
    throw error
  })
  return csrfReady
}

export async function withCsrf<T>(request: () => Promise<T>): Promise<T> {
  await ensureCsrf()
  try {
    return await request()
  } catch (error) {
    if (!isAxiosError(error) || error.response?.status !== 419) throw error
    csrfReady = undefined
    await ensureCsrf()
    return request()
  }
}
