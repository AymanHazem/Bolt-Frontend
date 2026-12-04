import { API_BASE_URL } from '../lib/api'
import type { AuthSession } from '../lib/auth'
import { extractHost } from '../lib/format'
import { Badge } from './ui/Badge'
import { Card } from './ui/Card'

interface HeroHeaderProps {
  previewAlias: string
  previewTtlLabel: string
  previewPermanent: boolean
  session: AuthSession | null
  vaultCount: number
}

export function HeroHeader({
  previewAlias,
  previewTtlLabel,
  previewPermanent,
  session,
  vaultCount,
}: HeroHeaderProps) {
  const apiHost = extractHost(API_BASE_URL)
  const displayAlias = previewAlias.trim() || 'a9x4k2'
  const isCustom = Boolean(previewAlias.trim())

  return (
    <section
      aria-labelledby="hero-heading"
      className="enter-1 grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-end"
    >
      <div className="space-y-4 lg:col-span-7">
        <h1
          id="hero-heading"
          className="text-3xl font-extrabold leading-[1.12] sm:text-5xl"
          style={{ color: 'var(--ink)' }}
        >
          Compress any URL.{' '}
          <span style={{ color: 'var(--solar)' }}>Route at cache speed.</span>
        </h1>
        <p
          className="max-w-xl text-base leading-relaxed sm:text-lg"
          style={{ color: 'var(--ink-secondary)' }}
        >
          Mint permanent 301 or expiring 302 redirects with custom aliases and cached 300x300 PNG
          QR codes. Sign in with Google to own, search, and deactivate your links across devices.
        </p>
      </div>

      {/* Live route preview card reflecting real form state, auth ownership & backend specs */}
      <div className="lg:col-span-5">
        <Card className="p-4 sm:p-5">
          <div className="space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <span
                className="font-mono text-[11px] font-medium uppercase tracking-wider"
                style={{ color: 'var(--ink-muted)' }}
              >
                Live route preview
              </span>
              <Badge tone={previewPermanent ? 'teal' : 'amber'}>{previewTtlLabel}</Badge>
            </div>

            <div
              className="flex items-center justify-between gap-2 rounded-[var(--radius-control)] border px-3 py-2.5 font-mono text-xs sm:text-sm"
              style={{
                borderColor: 'var(--wire)',
                backgroundColor: 'var(--bg-inset)',
              }}
            >
              <span className="truncate">
                <span style={{ color: 'var(--ink-muted)' }}>{apiHost}/</span>
                <span
                  className="font-semibold"
                  style={{ color: isCustom ? 'var(--solar)' : 'var(--laser)' }}
                >
                  {displayAlias}
                </span>
              </span>
              <span
                className="shrink-0 font-mono text-[10px] uppercase"
                style={{ color: 'var(--ink-muted)' }}
              >
                {isCustom ? 'custom' : 'random 6'}
              </span>
            </div>

            <dl
              className="tabular-nums grid grid-cols-3 gap-2 border-t pt-3 font-mono text-[11px]"
              style={{ borderColor: 'var(--wire)' }}
            >
              <div>
                <dt style={{ color: 'var(--ink-muted)' }}>Ownership</dt>
                <dd
                  className="mt-0.5 truncate font-semibold"
                  style={{ color: session ? 'var(--laser)' : 'var(--ink)' }}
                >
                  {session ? 'Google JWT' : 'Anonymous'}
                </dd>
              </div>
              <div>
                <dt style={{ color: 'var(--ink-muted)' }}>QR PNG</dt>
                <dd className="mt-0.5 font-semibold" style={{ color: 'var(--ink)' }}>
                  300x300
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
