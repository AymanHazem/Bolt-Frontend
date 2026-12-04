import { useCallback, useEffect, useState } from 'react'

export interface AuthSession {
  idToken: string
  sub: string
  email: string | null
  name: string | null
  exp: number
}

interface GoogleCredentialResponse {
  credential?: string
}

interface GoogleAccountsId {
  initialize: (config: {
    client_id: string
    callback: (response: GoogleCredentialResponse) => void
    auto_select?: boolean
    cancel_on_tap_outside?: boolean
  }) => void
  renderButton: (
    parent: HTMLElement,
    options: {
      type?: 'standard' | 'icon'
      theme?: 'outline' | 'filled_blue' | 'filled_black'
      size?: 'large' | 'medium' | 'small'
      text?: 'signin_with' | 'signup_with' | 'continue_with' | 'signin'
      shape?: 'rectangular' | 'pill' | 'circle' | 'square'
      logo_alignment?: 'left' | 'center'
      width?: number
    },
  ) => void
  disableAutoSelect: () => void
}

declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: GoogleAccountsId
      }
    }
  }
}

const AUTH_STORAGE_KEY = 'bolt:google-auth:v1'
const EXPIRY_BUFFER_MS = 10_000

const rawClientId = (import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined)?.trim()
export const GOOGLE_CLIENT_ID = rawClientId && rawClientId.length > 0 ? rawClientId : ''

let gisLoadPromise: Promise<void> | null = null

export function loadGisScript(): Promise<void> {
  if (!GOOGLE_CLIENT_ID) return Promise.resolve()
  if (window.google?.accounts?.id) return Promise.resolve()
  if (gisLoadPromise) return gisLoadPromise

  gisLoadPromise = new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://accounts.google.com/gsi/client"]',
    )
    if (existing) {
      existing.addEventListener('load', () => resolve(), { once: true })
      existing.addEventListener('error', () => reject(new Error('Failed to load Google Sign-In')), {
        once: true,
      })
      return
    }

    const script = document.createElement('script')
    script.src = 'https://accounts.google.com/gsi/client'
    script.async = true
    script.defer = true
    script.onload = () => resolve()
    script.onerror = () => {
      gisLoadPromise = null
      reject(new Error('Failed to load Google Sign-In'))
    }
    document.head.appendChild(script)
  })

  return gisLoadPromise
}

export function decodeGoogleIdToken(idToken: string): AuthSession | null {
  try {
    const parts = idToken.split('.')
    if (parts.length !== 3 || !parts[1]) return null
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/')
    const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, '=')
    const binary = atob(padded)
    const bytes = Uint8Array.from(binary, (ch) => ch.charCodeAt(0))
    const payload = JSON.parse(new TextDecoder().decode(bytes)) as Record<string, unknown>

    const sub = typeof payload.sub === 'string' ? payload.sub.trim() : ''
    const exp = typeof payload.exp === 'number' ? payload.exp : 0
    if (!sub || !exp) return null
    if (exp * 1000 <= Date.now() + EXPIRY_BUFFER_MS) return null

    return {
      idToken,
      sub,
      email: typeof payload.email === 'string' ? payload.email : null,
      name: typeof payload.name === 'string' ? payload.name : null,
      exp,
    }
  } catch {
    return null
  }
}

export function isSessionFresh(session: AuthSession | null): session is AuthSession {
  return Boolean(session && session.exp * 1000 > Date.now() + EXPIRY_BUFFER_MS)
}

function readStoredSession(): AuthSession | null {
  try {
    const raw = sessionStorage.getItem(AUTH_STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<AuthSession>
    if (typeof parsed?.idToken !== 'string') return null
    const verified = decodeGoogleIdToken(parsed.idToken)
    if (!verified) {
      sessionStorage.removeItem(AUTH_STORAGE_KEY)
      return null
    }
    return verified
  } catch {
    return null
  }
}

function persistSession(session: AuthSession | null): void {
  try {
    if (session) {
      sessionStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(session))
    } else {
      sessionStorage.removeItem(AUTH_STORAGE_KEY)
    }
  } catch {
    // Ignore storage restrictions
  }
}

export function useGoogleAuth(onExpired?: () => void) {
  const [session, setSession] = useState<AuthSession | null>(readStoredSession)

  const signOut = useCallback(() => {
    window.google?.accounts?.id?.disableAutoSelect()
    persistSession(null)
    setSession(null)
  }, [])

  const acceptCredential = useCallback((idToken: string): AuthSession | null => {
    const next = decodeGoogleIdToken(idToken)
    if (!next) return null
    persistSession(next)
    setSession(next)
    return next
  }, [])

  // Auto-expire session right before JWT exp so stale Bearer tokens are never sent
  useEffect(() => {
    if (!session) return
    const delay = Math.max(0, session.exp * 1000 - Date.now() - EXPIRY_BUFFER_MS)
    const timer = window.setTimeout(() => {
      persistSession(null)
      setSession(null)
      onExpired?.()
    }, delay)
    return () => window.clearTimeout(timer)
  }, [session, onExpired])

  const getValidToken = useCallback((): string | null => {
    if (!isSessionFresh(session)) {
      if (session) {
        persistSession(null)
        setSession(null)
        onExpired?.()
      }
      return null
    }
    return session.idToken
  }, [session, onExpired])

  return {
    session,
    isAuthenticated: isSessionFresh(session),
    googleConfigured: Boolean(GOOGLE_CLIENT_ID),
    acceptCredential,
    signOut,
    getValidToken,
  }
}
