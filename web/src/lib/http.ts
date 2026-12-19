import axios from 'axios'

export const http = axios.create({
  baseURL: import.meta.env.VITE_API_ORIGIN || 'http://localhost:8080',
  headers: { Accept: 'application/json' },
  withCredentials: true,
  withXSRFToken: true,
  timeout: 8000,
})
