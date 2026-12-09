const apiBase = import.meta.env.DEV ? '/api' : (import.meta.env.VITE_ADMIN_API_BASE || '/api').replace(/\/+$/, '')

export function apiURL(path: string) {
  return apiBase + '/' + path
}
