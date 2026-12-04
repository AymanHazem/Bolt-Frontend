import { API_BASE_URL } from '../lib/api'
import type { AuthSession } from '../lib/auth'
import { extractHost } from '../lib/format'
import type { ThemeMode } from '../lib/theme'
import { GoogleAuthControl } from './GoogleAuthControl'
import { Badge } from './ui/Badge'
import { MoonIcon, PauseIcon, PlayIcon, SegmentedSun, SunIcon } from './ui/Icons'

interface HeaderProps {
  theme: ThemeMode
  onToggleTheme: () => void
  motionPaused: boolean
  onToggleMotion: () => void
  session: AuthSession | null
  onSignedIn: (idToken: string) => void
  onSignOut: () => void
  onAuthError: (message: string) => void
  vaultCount: number
}

export function Header({
  theme,
  onToggleTheme,
  motionPaused,
  onToggleMotion,
  session,
  onSignedIn,
  onSignOut,
  onAuthError,
  vaultCount,
}: HeaderProps) {
  const apiHost = extractHost(API_BASE_URL)

  return (
    <header
      className="sticky top-0 z-40 w-full border-b"
      style={{
        borderColor: 'var(--wire)',
        backgroundColor: 'var(--bg-header)',
        backdropFilter: 'blur(14px)',
        WebkitBackdropFilter: 'blur(14px)',
      }}
    >
      <div className="sunset-bar" aria-hidden="true" />
      <div className="mx-auto flex min-h-16 max-w-[1140px] flex-wrap items-center justify-between gap-3 px-4 py-2 sm:px-6">
        <div className="flex min-w-0 items-center gap-3 sm:gap-6">
          <a
            href="#top"
            className="group inline-flex shrink-0 items-center gap-2.5 text-[var(--ink)] no-underline"
          >
            <SegmentedSun size={28} idPrefix="nav" />
            <span
              className="text-base font-extrabold tracking-tight uppercase transition-colors group-hover:text-[var(--solar)]"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              BOLT
            </span>
          </a>

          <nav aria-label="Workspace sections" className="hidden items-center gap-1 lg:flex">
            <a
              href="#shortener"
              className="rounded-[var(--radius-control)] px-3 py-2 text-xs font-semibold tracking-wide transition-colors hover:bg-[var(--bg-elevated)] hover:text-[var(--ink)]"
              style={{ color: 'var(--ink-secondary)' }}
            >
              Shortener
            </a>
            <a
              href="#inspector"
              className="rounded-[var(--radius-control)] px-3 py-2 text-xs font-semibold tracking-wide transition-colors hover:bg-[var(--bg-elevated)] hover:text-[var(--ink)]"
              style={{ color: 'var(--ink-secondary)' }}
            >
              Inspector
            </a>
            <a
              href="#recent-links"
              className="tabular-nums inline-flex items-center gap-1.5 rounded-[var(--radius-control)] px-3 py-2 text-xs font-semibold tracking-wide transition-colors hover:bg-[var(--bg-elevated)] hover:text-[var(--ink)]"
              style={{ color: 'var(--ink-secondary)' }}
            >
              <span>{session ? 'My links' : 'Local history'}</span>
              {vaultCount > 0 && (
                <span
                  className="rounded-[var(--radius-sharp)] px-1.5 py-0.5 font-mono text-[10px]"
                  style={{
                    backgroundColor: 'var(--bg-elevated)',
                    color: 'var(--solar)',
                  }}
                >
                  {vaultCount}
                </span>
              )}
            </a>
          </nav>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <Badge tone="neutral" className="hidden max-w-44 truncate xl:inline-flex">
            <span title={`Connected Bolt API: ${API_BASE_URL}`} className="truncate">
              {apiHost}
            </span>
          </Badge>

          <GoogleAuthControl
            theme={theme}
            session={session}
            onSignedIn={onSignedIn}
            onSignOut={onSignOut}
            onError={onAuthError}
          />

          <button
            type="button"
            onClick={onToggleMotion}
            aria-pressed={motionPaused}
            aria-label={motionPaused ? 'Resume horizon background motion' : 'Pause horizon background motion'}
            title={motionPaused ? 'Resume background motion' : 'Pause background motion'}
            className="inline-flex min-h-10 min-w-10 items-center justify-center rounded-[var(--radius-control)] border transition-colors hover:border-[var(--wire-strong)] hover:bg-[var(--bg-elevated)]"
            style={{
              borderColor: 'var(--wire)',
              backgroundColor: 'var(--bg-deck)',
              color: motionPaused ? 'var(--ink-muted)' : 'var(--laser)',
            }}
          >
            {motionPaused ? <PlayIcon size={14} /> : <PauseIcon size={14} />}
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to dawn light theme' : 'Switch to midnight synthwave theme'}
            title={theme === 'dark' ? 'Switch to dawn light theme' : 'Switch to midnight synthwave theme'}
            className="inline-flex min-h-10 items-center gap-2 rounded-[var(--radius-control)] border px-3 text-xs font-semibold transition-colors hover:border-[var(--wire-strong)] hover:bg-[var(--bg-elevated)]"
            style={{
              borderColor: 'var(--wire)',
              backgroundColor: 'var(--bg-deck)',
              color: 'var(--ink)',
            }}
          >
            {theme === 'dark' ? <SunIcon size={15} /> : <MoonIcon size={15} />}
            <span className="hidden sm:inline">{theme === 'dark' ? 'Dawn' : 'Midnight'}</span>
          </button>
        </div>
      </div>
    </header>
  )
}
