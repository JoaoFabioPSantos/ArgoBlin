const PROFILE_STORAGE_KEY = 'argoblin_profile_id'

export function getStoredProfileId(): string | null {
  return localStorage.getItem(PROFILE_STORAGE_KEY)
}

export function setStoredProfileId(id: string | null): void {
  if (!id) {
    localStorage.removeItem(PROFILE_STORAGE_KEY)
    return
  }
  localStorage.setItem(PROFILE_STORAGE_KEY, id)
}

export function getApiBaseUrl(): string {
  if (import.meta.env.VITE_API_URL) {
    return String(import.meta.env.VITE_API_URL).replace(/\/+$/, '')
  }
  const host = window.location.hostname || 'localhost'
  return `http://${host}:8080`
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const headers = new Headers(options.headers || {})
  if (!headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json')
  }

  const profileId = getStoredProfileId()
  if (profileId) {
    headers.set('X-Profile-ID', profileId)
  }

  const res = await fetch(`${getApiBaseUrl()}${path}`, {
    ...options,
    headers,
  })

  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    throw new Error(data.error || `Erro HTTP ${res.status}`)
  }
  return data as T
}