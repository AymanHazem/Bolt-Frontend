import { useId, useRef, useState } from 'react'
import {
  ALIAS_REGEX,
  BoltApiError,
  RESERVED_ALIASES,
  shortenUrl,
  type ShortenResponse,
} from '../lib/api'
import type { AuthSession } from '../lib/auth'
import { useAccessibleValidation } from '../lib/formValidation'
import { ActiveResultStrip } from './ActiveResultStrip'
import { Badge } from './ui/Badge'
import { Button } from './ui/Button'
import { Card } from './ui/Card'
import { AlertIcon, LinkIcon } from './ui/Icons'
import { Input } from './ui/Input'

export interface DraftPreview {
  alias: string
  ttlLabel: string
  permanent: boolean
}

interface ShortenDeckProps {
  urlInputRef: React.RefObject<HTMLInputElement | null>
  latestResult: ShortenResponse | null
  session: AuthSession | null
  getValidToken: () => string | null
  onAuthInvalid: (reason: string) => void
  onDraftChange: (draft: DraftPreview) => void
  onCreated: (result: ShortenResponse, owned: boolean) => void
  onOpenQr: (link: ShortenResponse) => void
  onNotify: (message: string, tone: 'success' | 'error' | 'info') => void
}

const TTL_OPTIONS = [
  { id: 'permanent', label: 'Permanent (301)', value: '' },
  { id: '1d', label: '1D', value: '1' },
  { id: '7d', label: '7D', value: '7' },
  { id: '30d', label: '30D', value: '30' },
  { id: 'custom', label: 'Custom', value: 'custom' },
] as const

function buildTtlLabel(ttlChoice: string, customDays: string): { label: string; permanent: boolean } {
  if (ttlChoice === '') {
    return { label: '301 Permanent', permanent: true }
  }
  if (ttlChoice === 'custom') {
    const parsed = Number.parseInt(customDays, 10)
    const days = Number.isInteger(parsed) && parsed >= 1 && parsed <= 365 ? parsed : '?'
    return { label: `302 · ${days}d TTL`, permanent: false }
  }
  return { label: `302 · ${ttlChoice}d TTL`, permanent: false }
}

export function ShortenDeck({
  urlInputRef,
  latestResult,
  session,
  getValidToken,
  onAuthInvalid,
  onDraftChange,
  onCreated,
  onOpenQr,
  onNotify,
}: ShortenDeckProps) {
  const formRef = useRef<HTMLFormElement>(null)
  const urlId = useId()
  const urlErrorId = useId()
  const aliasId = useId()
  const aliasErrorId = useId()
  const customDaysId = useId()
  const customDaysErrorId = useId()
  const includeQrId = useId()
  const ttlName = useId()

  const [originalUrl, setOriginalUrl] = useState('')
  const [customAlias, setCustomAlias] = useState('')
  const [ttlChoice, setTtlChoice] = useState<string>('')
  const [customDays, setCustomDays] = useState('14')
  const [includeQr, setIncludeQr] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [apiError, setApiError] = useState<string | null>(null)

  useAccessibleValidation(formRef)

  const syncDraft = (nextAlias: string, nextTtl: string, nextDays: string) => {
    const ttl = buildTtlLabel(nextTtl, nextDays)
    onDraftChange({
      alias: nextAlias,
      ttlLabel: ttl.label,
      permanent: ttl.permanent,
    })
  }

  const trimmedAlias = customAlias.trim()
  const aliasStatus: { label: string; tone: 'neutral' | 'teal' | 'rose' } = !trimmedAlias
    ? { label: 'Auto 6-char alias', tone: 'neutral' }
    : RESERVED_ALIASES.has(trimmedAlias.toLowerCase())
      ? { label: 'Reserved name', tone: 'rose' }
      : ALIAS_REGEX.test(trimmedAlias)
        ? { label: 'Alias format valid', tone: 'teal' }
        : { label: '3-30 chars [a-zA-Z0-9_-]', tone: 'rose' }

  const handleAliasChange = (value: string, input: HTMLInputElement) => {
    setCustomAlias(value)
    setApiError(null)
    syncDraft(value, ttlChoice, customDays)

    const trimmed = value.trim()
    if (trimmed && RESERVED_ALIASES.has(trimmed.toLowerCase())) {
      input.setCustomValidity(`"${trimmed}" is a reserved route alias. Choose another name.`)
    } else if (trimmed && !ALIAS_REGEX.test(trimmed)) {
      input.setCustomValidity('Use 3 to 30 characters: letters, numbers, hyphens, or underscores.')
    } else {
      input.setCustomValidity('')
    }
  }

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setApiError(null)

    const form = formRef.current
    if (form && !form.checkValidity()) {
      form.reportValidity()
      return
    }

    const expiresInDays =
      ttlChoice === ''
        ? undefined
        : ttlChoice === 'custom'
          ? Number.parseInt(customDays, 10)
          : Number.parseInt(ttlChoice, 10)

    if (
      expiresInDays !== undefined &&
      (!Number.isInteger(expiresInDays) || expiresInDays < 1 || expiresInDays > 365)
    ) {
      setApiError('Expiration must be a whole number between 1 and 365 days.')
      return
    }

    const token = getValidToken()
    setSubmitting(true)
    try {
      const created = await shortenUrl(
        {
          originalUrl,
          customAlias: customAlias.trim() || undefined,
          expiresInDays,
        },
        includeQr,
        token,
      )
      onCreated(created, Boolean(token))
      setOriginalUrl('')
      setCustomAlias('')
      setTtlChoice('')
      syncDraft('', '', customDays)
      form?.reset()
      onNotify(
        token ? `Created /${created.alias} under your account` : `Created anonymous /${created.alias}`,
        'success',
      )
    } catch (err) {
      if (err instanceof BoltApiError) {
        if (err.status === 401) {
          onAuthInvalid('Your Google token was rejected or expired. Sign in again, or retry as guest.')
          setApiError('Google token rejected by server (401). Session cleared; submit again for an anonymous link or sign in again.')
        } else if (err.code === 'CONFLICT') {
          setApiError(`${err.message} Pick another custom alias or leave it blank for a random one.`)
        } else if (err.code === 'RESERVED_ALIAS') {
          setApiError(`${err.message} Choose an alias outside Bolt's reserved paths.`)
        } else {
          setApiError(err.message)
        }
      } else {
        setApiError('Cannot reach the Bolt API. Verify the backend is running and VITE_API_BASE_URL is set.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  const ownerBadgeLabel = session
    ? `Owner: ${session.email ?? session.name ?? 'Google user'}`
    : 'Anonymous link (undeletable)'

  return (
    <Card as="section" id="shortener" aria-label="Create a short link" sunsetBar className="enter-2">
      {/* Deck status header */}
      <div
        className="flex flex-wrap items-center justify-between gap-2 border-b px-5 py-3 sm:px-6"
        style={{
          borderColor: 'var(--wire)',
          backgroundColor: 'var(--bg-inset)',
        }}
      >
        <div className="flex flex-wrap items-center gap-2 font-mono text-xs" style={{ color: 'var(--ink-secondary)' }}>
          <LinkIcon size={14} style={{ color: 'var(--solar)' }} />
          <span>POST /urls</span>
          <span style={{ color: 'var(--wire-strong)' }}>|</span>
          <span className="tabular-nums" style={{ color: 'var(--ink-muted)' }}>
            {originalUrl.length.toLocaleString()} / 2,048 chars
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={session ? 'teal' : 'neutral'}>{ownerBadgeLabel}</Badge>
          <Badge tone={aliasStatus.tone}>{aliasStatus.label}</Badge>
        </div>
      </div>

      <form ref={formRef} onSubmit={handleSubmit} noValidate className="space-y-5 p-5 sm:p-6">
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-start">
          <div className="lg:col-span-6">
            <Input
              id={urlId}
              name="originalUrl"
              type="url"
              required
              maxLength={2048}
              pattern="https?://.+"
              autoComplete="url"
              mono
              label="Destination URL"
              placeholder="https://example.com/path/to/resource"
              value={originalUrl}
              clearable
              clearLabel="Clear destination URL"
              onClear={() => {
                setOriginalUrl('')
                setApiError(null)
                urlInputRef.current?.focus()
              }}
              onChange={(event) => {
                setOriginalUrl(event.target.value)
                setApiError(null)
              }}
              errorId={urlErrorId}
              errorText="Enter a full http:// or https:// URL up to 2,048 characters."
              ref={urlInputRef}
            />
          </div>

          <div className="lg:col-span-4">
            <Input
              id={aliasId}
              name="customAlias"
              type="text"
              minLength={3}
              maxLength={30}
              pattern="[a-zA-Z0-9_-]{3,30}"
              autoComplete="off"
              mono
              prefix="/"
              label="Custom alias (optional)"
              placeholder="launch-26"
              value={customAlias}
              onChange={(event) => handleAliasChange(event.target.value, event.target)}
              errorId={aliasErrorId}
              errorText="3 to 30 letters, numbers, hyphens, or underscores; reserved names excluded."
            />
          </div>

          <div className="lg:col-span-2">
            <span
              aria-hidden="true"
              className="mb-1.5 hidden text-xs font-semibold tracking-wide uppercase lg:block"
            >
              &nbsp;
            </span>
            <Button
              type="submit"
              variant="primary"
              size="lg"
              loading={submitting}
              loadingLabel="Shortening..."
              className="h-11 w-full text-xs tracking-wide uppercase"
            >
              <span>Shorten</span>
            </Button>
          </div>
        </div>

        <div
          className="flex flex-col gap-4 border-t pt-4 md:flex-row md:items-center md:justify-between"
          style={{ borderColor: 'var(--wire)' }}
        >
          {/* Hardware rocker switch for ?includeQr=true|false */}
          <label
            htmlFor={includeQrId}
            className="inline-flex min-h-10 items-center gap-3 text-sm select-none"
            style={{ color: 'var(--ink-secondary)' }}
          >
            <input
              id={includeQrId}
              type="checkbox"
              checked={includeQr}
              onChange={(event) => setIncludeQr(event.target.checked)}
              className="visually-hidden"
            />
            <span className="rocker-switch" aria-hidden="true">
              <span className="rocker-switch-thumb" />
            </span>
            <span>Include inline QR PNG</span>
          </label>

          {/* TTL segmented rail */}
          <div className="flex flex-wrap items-center gap-3">
            <fieldset className="flex flex-wrap items-center gap-2.5 border-0 p-0">
              <legend className="visually-hidden">Link expiration policy</legend>
              <span
                aria-hidden="true"
                className="font-mono text-xs uppercase tracking-wider"
                style={{ color: 'var(--ink-muted)' }}
              >
                TTL
              </span>
              <div className="ttl-group">
                {TTL_OPTIONS.map((option) => (
                  <label key={option.id} className="ttl-option">
                    <input
                      type="radio"
                      name={ttlName}
                      value={option.value}
                      checked={ttlChoice === option.value}
                      onChange={() => {
                        setTtlChoice(option.value)
                        setApiError(null)
                        syncDraft(customAlias, option.value, customDays)
                      }}
                      className="visually-hidden"
                    />
                    <span>{option.label}</span>
                  </label>
                ))}
              </div>
            </fieldset>

            {ttlChoice === 'custom' && (
              <div className="bolt-field-group flex items-center gap-2">
                <label htmlFor={customDaysId} className="visually-hidden">
                  Custom expiration days (1 to 365)
                </label>
                <div className="bolt-field flex h-10 w-24 items-center overflow-hidden">
                  <input
                    id={customDaysId}
                    type="number"
                    min={1}
                    max={365}
                    required
                    value={customDays}
                    onChange={(event) => {
                      setCustomDays(event.target.value)
                      setApiError(null)
                      syncDraft(customAlias, ttlChoice, event.target.value)
                    }}
                    data-error={customDaysErrorId}
                    className="bolt-input-raw tabular-nums h-10 w-full bg-transparent px-2.5 font-mono text-xs text-[var(--ink)] focus:outline-none"
                  />
                  <span
                    className="pr-2.5 font-mono text-[11px]"
                    style={{ color: 'var(--ink-muted)' }}
                  >
                    d
                  </span>
                </div>
                <span id={customDaysErrorId} className="field-error-msg">
                  1 to 365 days
                </span>
              </div>
            )}
          </div>
        </div>

        {apiError && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-[var(--radius-control)] border px-3.5 py-3 text-sm"
            style={{
              borderColor: 'var(--rose-border)',
              backgroundColor: 'var(--rose-soft)',
              color: 'var(--rose)',
            }}
          >
            <AlertIcon size={16} className="mt-0.5 shrink-0" />
            <span>{apiError}</span>
          </div>
        )}
      </form>

      {latestResult && (
        <ActiveResultStrip
          key={latestResult.alias}
          result={latestResult}
          onOpenQr={onOpenQr}
          onNotify={onNotify}
        />
      )}
    </Card>
  )
}
