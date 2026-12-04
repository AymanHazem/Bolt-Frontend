import { useEffect, useRef, useState } from 'react'
import { GOOGLE_CLIENT_ID, loadGisScript, type AuthSession } from '../lib/auth'
import type { ThemeMode } from '../lib/theme'
import { Badge } from './ui/Badge'
import { LogOutIcon } from './ui/Icons'

interface GoogleAuthControlProps {
  theme: ThemeMode
  session: AuthSession | null
  onSignedIn: (idToken: string) => void
  onSignOut: () => void
  onError: (message: string) => void
}

function GoogleMark({ size = 15 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" className="shrink-0">
      <path
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
        fill="#4285F4"
      />
      <path
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
        fill="#34A853"
      />
      <path
        d="M5.84 14.09a6.97 6.97 0 0 1 0-4.18V7.07H2.18a11.01 11.01 0 0 0 0 9.86l3.66-2.84z"
        fill="#FBBC05"
      />
      <path
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
        fill="#EA4335"
      />
    </svg>
  )
}

function getInitial(session: AuthSession): string {
  const source = session.name?.trim() || session.email?.trim() || 'U'
  return source.charAt(0).toUpperCase()
}

function getDisplayHandle(session: AuthSession): string {
  if (session.name?.trim()) return session.name.trim()
  if (session.email?.trim()) return session.email.split('@')[0] || session.email
  return 'Account'
}

export function GoogleAuthControl({
  theme,
  session,
  onSignedIn,
  onSignOut,
  onError,
}: GoogleAuthControlProps) {
  const buttonHostRef = useRef<HTMLDivElement>(null)
  const callbackRef = useRef(onSignedIn)
  const errorRef = useRef(onError)
  const [loadFailed, setLoadFailed] = useState(false)
  const [retryCount, setRetryCount] = useState(0)

  useEffect(() => {
    callbackRef.current = onSignedIn
    errorRef.current = onError
  }, [onSignedIn, onError])

  useEffect(() => {
    if (session || !GOOGLE_CLIENT_ID) return
    let cancelled = false
    const hostEl = buttonHostRef.current

    loadGisScript()
      .then(() => {
        if (cancelled) return
        const gis = window.google?.accounts?.id
        const host = buttonHostRef.current
        if (!gis || !host) return

        setLoadFailed(false)
        gis.initialize({
          client_id: GOOGLE_CLIENT_ID,
          callback: (resp) => {
            if (resp.credential) {
              callbackRef.current(resp.credential)
            } else {
              errorRef.current('Google Sign-In did not return an ID token.')
            }
          },
          cancel_on_tap_outside: true,
        })

        host.innerHTML = ''
        gis.renderButton(host, {
          type: 'standard',
          theme: theme === 'dark' ? 'filled_black' : 'outline',
          size: 'large',
          text: 'signin',
          shape: 'rectangular',
          width: 180,
        })
      })
      .catch(() => {
        if (!cancelled) {
          setLoadFailed(true)
        }
      })

    return () => {
      cancelled = true
      if (hostEl) {
        hostEl.innerHTML = ''
      }
    }
  }, [session, theme, retryCount])

  if (session) {
    const fullIdentity = session.email ?? session.name ?? 'Signed in'
    const shortHandle = getDisplayHandle(session)

    return (
      <div
        key="auth-signed-in"
        className="inline-flex min-h-10 items-center gap-2 rounded-[var(--radius-control)] border pl-2 pr-1.5"
        style={{
          borderColor: 'var(--wire-strong)',
          backgroundColor: 'var(--bg-deck)',
        }}
      >
        <span
          aria-hidden="true"
          className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-[var(--radius-sharp)] border font-mono text-[11px] font-bold"
          style={{
            borderColor: 'var(--solar-border)',
            backgroundColor: 'var(--solar-soft)',
            color: 'var(--solar)',
          }}
        >
          {getInitial(session)}
        </span>

        <span
          className="hidden max-w-32 truncate font-mono text-xs font-medium sm:inline"
          style={{ color: 'var(--ink)' }}
          title={fullIdentity}
        >
          {shortHandle}
        </span>

        <span
          aria-hidden="true"
          className="hidden h-4 w-px sm:inline-block"
          style={{ backgroundColor: 'var(--wire)' }}
        />

        <button
          type="button"
          onClick={onSignOut}
          aria-label={`Sign out ${fullIdentity}`}
          title={`Sign out (${fullIdentity})`}
          className="inline-flex h-7 items-center gap-1.5 rounded-[var(--radius-sharp)] px-2 text-xs font-semibold transition-colors hover:bg-[var(--rose-soft)] hover:text-[var(--rose)]"
          style={{ color: 'var(--ink-secondary)' }}
        >
          <LogOutIcon size={13} />
          <span className="hidden md:inline">Sign out</span>
        </button>
      </div>
    )
  }

  if (!GOOGLE_CLIENT_ID) {
    return (
      <span
        key="auth-guest-only"
        title="Set VITE_GOOGLE_CLIENT_ID in .env.local to enable Google Sign-In and link ownership"
      >
        <Badge tone="neutral">Guest mode</Badge>
      </span>
    )
  }

  if (loadFailed) {
    return (
      <button
        key="auth-retry"
        type="button"
        onClick={() => setRetryCount((c) => c + 1)}
        className="inline-flex min-h-10 items-center gap-2 rounded-[var(--radius-control)] border px-3 text-xs font-semibold transition-colors hover:border-[var(--wire-strong)] hover:bg-[var(--bg-elevated)]"
        style={{
          borderColor: 'var(--rose-border)',
          backgroundColor: 'var(--rose-soft)',
          color: 'var(--rose)',
        }}
      >
        <GoogleMark size={14} />
        <span>Retry sign-in</span>
      </button>
    )
  }

  return (
    <div
      key="auth-signin-trigger"
      className="group relative inline-flex min-h-10 items-center justify-center overflow-hidden rounded-[var(--radius-control)] border px-3.5 transition-colors focus-within:border-[var(--solar)] hover:border-[var(--solar-border)] hover:bg-[var(--bg-elevated)]"
      style={{
        borderColor: 'var(--wire)',
        backgroundColor: 'var(--bg-deck)',
        color: 'var(--ink)',
      }}
    >
      {/* Synthwave visual button face */}
      <span className="pointer-events-none inline-flex items-center gap-2 text-xs font-semibold">
        <GoogleMark size={15} />
        <span>Sign in</span>
      </span>

      {/* Real Google Identity Services interactive layer (delivers genuine id_token on click) */}
      <div
        ref={buttonHostRef}
        aria-label="Sign in with Google"
        className="absolute inset-0 z-10 flex items-center justify-center overflow-hidden opacity-[0.0001]"
        style={{ transform: 'scale(1.25)' }}
      />
    </div>
  )
}
