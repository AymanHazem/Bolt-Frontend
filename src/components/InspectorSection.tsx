import { useId, useState } from 'react'
import {
  ALIAS_REGEX,
  BoltApiError,
  extractAliasInput,
  getUrlInfo,
  type ShortenResponse,
} from '../lib/api'
import { formatRedirectSummary, formatShortDate } from '../lib/format'
import type { StoredLink } from '../lib/storage'
import { Badge } from './ui/Badge'
import { Button } from './ui/Button'
import { Card } from './ui/Card'
import {
  AlertIcon,
  CheckIcon,
  CopyIcon,
  ExternalIcon,
  LockIcon,
  QrIcon,
  SearchIcon,
  TrashIcon,
} from './ui/Icons'

interface InspectorSectionProps {
  isAuthenticated: boolean
  recentLinks: StoredLink[]
  onFound: (link: ShortenResponse) => void
  onOpenQr: (link: ShortenResponse) => void
  onRequestDelete: (alias: string) => void
  onNotify: (message: string, tone: 'success' | 'error' | 'info') => void
}

export function InspectorSection({
  isAuthenticated,
  recentLinks,
  onFound,
  onOpenQr,
  onRequestDelete,
  onNotify,
}: InspectorSectionProps) {
  const inputId = useId()
  const [query, setQuery] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [inspected, setInspected] = useState<ShortenResponse | null>(null)
  const [copied, setCopied] = useState(false)

  const runLookup = async (rawValue: string) => {
    setError(null)
    setInspected(null)

    const alias = extractAliasInput(rawValue)
    if (!alias || !ALIAS_REGEX.test(alias)) {
      setError('Enter a valid alias (3 to 30 letters, numbers, hyphens, or underscores) or paste a full short URL.')
      return
    }

    setLoading(true)
    try {
      const info = await getUrlInfo(alias, false)
      setInspected(info)
      onFound(info)
    } catch (err) {
      if (err instanceof BoltApiError) {
        setError(
          err.status === 404
            ? `Alias "/${alias}" was not found, has expired, or was deactivated.`
            : err.message,
        )
      } else {
        setError('Cannot reach the Bolt API. Check the backend server and try again.')
      }
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    void runLookup(query)
  }

  const handleCopy = async () => {
    if (!inspected) return
    try {
      await navigator.clipboard.writeText(inspected.shortUrl)
      setCopied(true)
      onNotify(`Copied ${inspected.shortUrl}`, 'success')
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      onNotify('Clipboard access was blocked by the browser.', 'error')
    }
  }

  const quickChips = recentLinks.slice(0, 4)

  return (
    <section id="inspector" aria-labelledby="inspector-heading" className="space-y-3.5">
      <div className="space-y-1">
        <h2 id="inspector-heading" className="text-xl font-bold" style={{ color: 'var(--ink)' }}>
          Alias inspector
        </h2>
        <p className="text-sm" style={{ color: 'var(--ink-secondary)' }}>
          Public metadata lookup via <code className="font-mono text-xs">GET /urls/&#123;alias&#125;</code>.
        </p>
      </div>

      <Card className="p-5">
        <form onSubmit={handleSubmit} className="space-y-3">
          <label htmlFor={inputId} className="visually-hidden">
            Alias or full Bolt short URL to inspect
          </label>
          <div className="bolt-field flex min-h-11 items-center px-3">
            <SearchIcon
              size={15}
              className="mr-2.5 shrink-0"
              style={{ color: 'var(--ink-muted)' }}
            />
            <input
              id={inputId}
              type="text"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value)
                setError(null)
              }}
              placeholder="Alias or full short URL"
              className="bolt-input-raw h-11 w-full bg-transparent font-mono text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:outline-none"
            />
          </div>

          <Button
            type="submit"
            variant="secondary"
            size="md"
            loading={loading}
            loadingLabel="Checking server..."
            className="w-full"
          >
            <SearchIcon size={15} />
            <span>Inspect alias</span>
          </Button>
        </form>

        {quickChips.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center gap-1.5">
            <span className="mr-1 font-mono text-[11px]" style={{ color: 'var(--ink-muted)' }}>
              Recent:
            </span>
            {quickChips.map((item) => (
              <button
                key={item.alias}
                type="button"
                onClick={() => {
                  setQuery(item.alias)
                  void runLookup(item.alias)
                }}
                className="rounded-[var(--radius-sharp)] border px-2 py-1 font-mono text-[11px] transition-colors hover:border-[var(--solar-border)] hover:text-[var(--solar)]"
                style={{
                  borderColor: 'var(--wire)',
                  backgroundColor: 'var(--bg-inset)',
                  color: 'var(--ink-secondary)',
                }}
              >
                /{item.alias}
              </button>
            ))}
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2.5 rounded-[var(--radius-control)] border px-3.5 py-2.5 text-sm"
            style={{
              borderColor: 'var(--rose-border)',
              backgroundColor: 'var(--rose-soft)',
              color: 'var(--rose)',
            }}
          >
            <AlertIcon size={16} className="mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {inspected && (
          <div
            className="mt-5 space-y-4 border-t pt-4"
            style={{ borderColor: 'var(--wire)' }}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-base font-semibold" style={{ color: 'var(--solar)' }}>
                /{inspected.alias}
              </span>
              <Badge tone={inspected.permanent ? 'teal' : 'amber'}>
                {formatRedirectSummary(inspected.permanent, inspected.expiresAt)}
              </Badge>
            </div>

            <dl
              className="tabular-nums grid grid-cols-2 gap-3 rounded-[var(--radius-control)] border p-3 font-mono text-xs"
              style={{
                borderColor: 'var(--wire)',
                backgroundColor: 'var(--bg-inset)',
              }}
            >
              <div>
                <dt style={{ color: 'var(--ink-muted)' }}>Created</dt>
                <dd className="mt-0.5" style={{ color: 'var(--ink)' }}>
                  {formatShortDate(inspected.createdAt)}
                </dd>
              </div>
              <div>
                <dt style={{ color: 'var(--ink-muted)' }}>Expires</dt>
                <dd className="mt-0.5" style={{ color: 'var(--ink)' }}>
                  {inspected.permanent ? 'Never (301)' : formatShortDate(inspected.expiresAt)}
                </dd>
              </div>
              <div className="col-span-2">
                <dt style={{ color: 'var(--ink-muted)' }}>Destination</dt>
                <dd
                  className="mt-0.5 break-all text-[11px]"
                  style={{ color: 'var(--ink-secondary)' }}
                >
                  {inspected.originalUrl}
                </dd>
              </div>
            </dl>

            <div className="flex flex-wrap items-center gap-2">
              <Button variant="secondary" size="sm" onClick={handleCopy} className="flex-1">
                {copied ? <CheckIcon size={14} /> : <CopyIcon size={14} />}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </Button>
              <Button variant="secondary" size="sm" onClick={() => onOpenQr(inspected)}>
                <QrIcon size={14} />
                <span>QR</span>
              </Button>
              <a
                href={inspected.shortUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-9 items-center gap-1.5 rounded-[var(--radius-control)] border px-3 text-xs font-medium no-underline transition-colors hover:border-[var(--wire-strong)] hover:bg-[var(--bg-elevated)]"
                style={{
                  borderColor: 'var(--wire)',
                  backgroundColor: 'var(--bg-deck)',
                  color: 'var(--ink)',
                }}
              >
                <ExternalIcon size={14} />
                <span>Open</span>
              </a>
              {isAuthenticated ? (
                <Button
                  variant="destructive-subtle"
                  size="sm"
                  onClick={() => onRequestDelete(inspected.alias)}
                  title="Deactivate link (if owned by your Google account)"
                >
                  <TrashIcon size={14} />
                  <span>Deactivate</span>
                </Button>
              ) : (
                <Button
                  variant="secondary"
                  size="sm"
                  disabled
                  title="Sign in with Google to deactivate links you own"
                >
                  <LockIcon size={13} />
                  <span>Owner only</span>
                </Button>
              )}
            </div>
          </div>
        )}
      </Card>
    </section>
  )
}
