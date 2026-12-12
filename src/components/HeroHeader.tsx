import type { ReactNode } from 'react'
import type { AuthSession } from '../lib/auth'
import type { AliasCheckState } from '../lib/useAliasAvailability'
import { Card } from './ui/Card'

interface HeroHeaderProps {
  previewAlias: string
  aliasCheckState: AliasCheckState
  session: AuthSession | null
  vaultCount: number
  children?: ReactNode
}

const PREVIEW_BASE_URL = 'https://bolt-shortener.vercel.app/'

export function HeroHeader({
  previewAlias,
  aliasCheckState,
  session,
  vaultCount,
  children,
}: HeroHeaderProps) {
  const displayAlias = previewAlias.trim() || 'a9x4k2'
  const isCustom = Boolean(previewAlias.trim())

  const statusMeta: { text: string; color: string } =
    aliasCheckState === 'empty'
      ? { text: 'random 6', color: 'var(--ink-muted)' }
      : aliasCheckState === 'checking'
        ? { text: 'checking...', color: 'var(--solar)' }
        : aliasCheckState === 'available'
          ? { text: 'available', color: 'var(--laser)' }
          : aliasCheckState === 'taken'
            ? { text: 'unavailable', color: 'var(--rose)' }
            : aliasCheckState === 'invalid_format'
              ? { text: 'invalid format', color: 'var(--rose)' }
              : { text: 'custom alias', color: 'var(--solar)' }

  const aliasColor = !isCustom
    ? 'var(--laser)'
    : aliasCheckState === 'taken' || aliasCheckState === 'invalid_format'
      ? 'var(--rose)'
      : 'var(--solar)'

  return (
    <section
      aria-labelledby="hero-heading"
      className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-end lg:gap-x-6 lg:gap-y-12"
    >
      <div className="enter-1 order-1 space-y-4 lg:col-span-7">
        <h1
          id="hero-heading"
          className="text-3xl font-extrabold leading-[1.12] sm:text-5xl"
          style={{ color: 'var(--ink)' }}
        >
          Turn long links into{' '}
          <span style={{ color: 'var(--solar)' }}>pure lightning.</span>
        </h1>
        <p
          className="max-w-xl text-base leading-relaxed sm:text-lg"
          style={{ color: 'var(--ink-secondary)' }}
        >
          Forge crisp, memorable short links in a flash with custom names and instant QR codes.
          Sign in with Google to keep every link in your personal vault, ready to find or retire
          whenever you choose.
        </p>
      </div>

      {children && <div className="order-2 lg:order-3 lg:col-span-12">{children}</div>}

      {/* Live route preview card: below form on mobile, beside hero headline on desktop */}
      <div className="enter-1 order-3 lg:order-2 lg:col-span-5">
        <Card className="p-4 sm:p-5">
          <div className="space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <span
                className="font-mono text-[11px] font-medium uppercase tracking-wider"
                style={{ color: 'var(--ink-muted)' }}
              >
                Live route preview
              </span>
              <span
                className="shrink-0 font-mono text-[10px] uppercase tracking-wider"
                style={{ color: statusMeta.color }}
              >
                {statusMeta.text}
              </span>
            </div>

            <div
              className="flex items-center rounded-[var(--radius-control)] border px-3 py-2.5 font-mono text-xs"
              style={{
                borderColor: 'var(--wire)',
                backgroundColor: 'var(--bg-inset)',
              }}
            >
              <span className="min-w-0 truncate" title={`${PREVIEW_BASE_URL}${displayAlias}`}>
                <span style={{ color: 'var(--ink-muted)' }}>{PREVIEW_BASE_URL}</span>
                <span
                  className="font-semibold"
                  style={{ color: aliasColor }}
                >
                  {displayAlias}
                </span>
              </span>
            </div>

            <dl
              className="tabular-nums grid grid-cols-3 gap-2 border-t pt-3 font-mono text-[11px]"
              style={{ borderColor: 'var(--wire)' }}
            >
              <div className="min-w-0">
                <dt style={{ color: 'var(--ink-muted)' }}>Ownership</dt>
                <dd
                  className="mt-0.5 truncate font-semibold"
                  style={{ color: session ? 'var(--laser)' : 'var(--ink)' }}
                  title={session ? (session.name ?? session.email ?? 'Google user') : 'Guest'}
                >
                  {session ? (session.name ?? session.email ?? 'Google user') : 'Guest'}
                </dd>
              </div>
              <div>
                <dt style={{ color: 'var(--ink-muted)' }}>QR code</dt>
                <dd className="mt-0.5 font-semibold" style={{ color: 'var(--ink)' }}>
                  Instant PNG
                </dd>
              </div>
              <div>
                <dt style={{ color: 'var(--ink-muted)' }}>
                  {session ? 'My links' : 'Local history'}
                </dt>
                <dd className="mt-0.5 font-semibold" style={{ color: 'var(--solar)' }}>
                  {vaultCount} {vaultCount === 1 ? 'link' : 'links'}
                </dd>
              </div>
            </dl>
          </div>
        </Card>
      </div>
    </section>
  )
}
