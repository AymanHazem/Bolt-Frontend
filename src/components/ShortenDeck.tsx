import { useEffect, useId, useRef, useState } from 'react'
import {
  ALIAS_REGEX,
  BoltApiError,
  shortenUrl,
  type ShortenResponse,
} from '../lib/api'
import type { AuthSession } from '../lib/auth'
import { useAccessibleValidation } from '../lib/formValidation'
import { useAliasAvailability, type AliasCheckState } from '../lib/useAliasAvailability'
import { ActiveResultStrip } from './ActiveResultStrip'
import { Badge } from './ui/Badge'
import { Button } from './ui/Button'
import { Card } from './ui/Card'
import { AlertIcon, CheckIcon, LinkIcon, SpinnerIcon } from './ui/Icons'
import { Input } from './ui/Input'

interface ShortenDeckProps {
  urlInputRef: React.RefObject<HTMLInputElement | null>
  latestResult: ShortenResponse | null
  session: AuthSession | null
  getValidToken: () => string | null
  availabilityRefreshTick: number
  onAuthInvalid: (reason: string) => void
  onAliasPreviewChange: (alias: string) => void
  onAvailabilityChange: (state: AliasCheckState) => void
  onCreated: (result: ShortenResponse, owned: boolean) => void
  onOpenQr: (link: ShortenResponse) => void
  onNotify: (message: string, tone: 'success' | 'error' | 'info') => void
}

const TTL_OPTIONS = [
  { id: 'permanent', label: 'Permanent', value: '' },
  { id: '1d', label: '1D', value: '1' },
  { id: '7d', label: '7D', value: '7' },
  { id: '30d', label: '30D', value: '30' },
  { id: 'custom', label: 'Custom', value: 'custom' },
] as const

export function ShortenDeck({
  urlInputRef,
  latestResult,
  session,
  getValidToken,
  availabilityRefreshTick,
  onAuthInvalid,
  onAliasPreviewChange,
  onAvailabilityChange,
  onCreated,
  onOpenQr,
  onNotify,
}: ShortenDeckProps) {
  const formRef = useRef<HTMLFormElement>(null)
  const aliasInputRef = useRef<HTMLInputElement>(null)
  const urlId = useId()
  const urlErrorId = useId()
  const aliasId = useId()
  const aliasLiveId = useId()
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

  const trimmedAlias = customAlias.trim()
  const aliasCheck = useAliasAvailability(customAlias, availabilityRefreshTick)

  useEffect(() => {
    onAvailabilityChange(aliasCheck)
    const input = aliasInputRef.current
    if (!input) return

    if (aliasCheck === 'invalid_format') {
      input.setCustomValidity('Use 3 to 30 characters: letters, numbers, hyphens, or underscores.')
      input.setAttribute('aria-invalid', 'true')
    } else if (aliasCheck === 'taken') {
      input.setCustomValidity(`Alias "/${trimmedAlias}" is unavailable. Choose another name.`)
      input.setAttribute('aria-invalid', 'true')
    } else {
      input.setCustomValidity('')
      input.setAttribute('aria-invalid', 'false')
    }
  }, [aliasCheck, trimmedAlias, onAvailabilityChange])

  const aliasStatus: { label: string; tone: 'neutral' | 'teal' | 'rose' } =
    aliasCheck === 'empty'
      ? { label: 'Auto 6-char alias', tone: 'neutral' }
      : aliasCheck === 'checking'
        ? { label: 'Checking availability...', tone: 'neutral' }
        : aliasCheck === 'available'
          ? { label: 'Alias available', tone: 'teal' }
          : aliasCheck === 'taken'
            ? { label: 'Alias unavailable', tone: 'rose' }
            : aliasCheck === 'invalid_format'
              ? { label: '3-30 chars [a-zA-Z0-9_-]', tone: 'rose' }
              : { label: 'Alias format valid', tone: 'neutral' }

  const aliasSuffix =
    aliasCheck === 'checking' ? (
      <SpinnerIcon size={14} style={{ color: 'var(--ink-muted)' }} />
    ) : aliasCheck === 'available' ? (
      <CheckIcon size={15} style={{ color: 'var(--laser)' }} />
    ) : aliasCheck === 'taken' ? (
      <AlertIcon size={15} style={{ color: 'var(--rose)' }} />
    ) : undefined

  const aliasStatusBorder: 'default' | 'valid' | 'invalid' =
    aliasCheck === 'available'
      ? 'valid'
      : aliasCheck === 'taken' || aliasCheck === 'invalid_format'
        ? 'invalid'
        : 'default'

  const aliasLiveStatus: { id: string; text: string; tone: 'teal' | 'rose' | 'muted' } | null =
    aliasCheck === 'checking'
      ? { id: aliasLiveId, text: `Checking /${trimmedAlias}...`, tone: 'muted' }
      : aliasCheck === 'available'
        ? { id: aliasLiveId, text: `/${trimmedAlias} is available`, tone: 'teal' }
        : aliasCheck === 'taken'
          ? { id: aliasLiveId, text: `/${trimmedAlias} is unavailable`, tone: 'rose' }
          : aliasCheck === 'invalid_format'
            ? {
                id: aliasLiveId,
                text: 'Use 3 to 30 letters, numbers, hyphens, or underscores',
                tone: 'rose',
              }
            : null

  const handleAliasChange = (value: string, input?: HTMLInputElement | null) => {
    setCustomAlias(value)
    setApiError(null)
    onAliasPreviewChange(value)

    const target = input ?? aliasInputRef.current
    if (!target) return
    const trimmed = value.trim()
    if (trimmed && !ALIAS_REGEX.test(trimmed)) {
      target.setCustomValidity('Use 3 to 30 characters: letters, numbers, hyphens, or underscores.')
    } else {
      target.setCustomValidity('')
    }
  }

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setApiError(null)

    if (aliasCheck === 'taken' || aliasCheck === 'invalid_format') {
      aliasInputRef.current?.focus()
      return
    }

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
      onAliasPreviewChange('')
      form?.reset()
      onNotify(
        token ? `Created /${created.alias} under your account` : `Created /${created.alias}`,
        'success',
      )
    } catch (err) {
      if (err instanceof BoltApiError) {
        if (err.status === 401) {
          onAuthInvalid('Your Google token was rejected or expired. Sign in again, or retry as guest.')
          setApiError('Google token rejected by server (401). Session cleared; submit again as guest or sign in again.')
        } else if (err.code === 'CONFLICT') {
          setApiError(
            trimmedAlias
              ? `Alias "/${trimmedAlias}" is unavailable. Pick another custom alias or leave it blank for a random one.`
              : `${err.message} Pick another custom alias or leave it blank for a random one.`,
          )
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
          {session && (
            <Badge tone="teal">
              Owner: {session.name ?? session.email ?? 'Google user'}
            </Badge>
          )}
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
              ref={aliasInputRef}
              name="customAlias"
              type="text"
              minLength={3}
              maxLength={30}
              pattern="[a-zA-Z0-9_-]{3,30}"
              autoComplete="off"
              mono
              prefix="/"
              suffix={aliasSuffix}
              statusBorder={aliasStatusBorder}
              liveStatus={aliasLiveStatus}
              label="Custom alias (optional)"
              placeholder="launch-26"
              value={customAlias}
              clearable
              clearLabel="Clear custom alias"
              onClear={() => {
                handleAliasChange('')
                aliasInputRef.current?.focus()
              }}
              onChange={(event) => handleAliasChange(event.target.value, event.target)}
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
          {/* Hardware rocker switch only (native checkbox permanently hidden via .sr-control) */}
          <label
            htmlFor={includeQrId}
            className="relative inline-flex min-h-10 items-center gap-3 text-sm select-none"
            style={{ color: 'var(--ink-secondary)' }}
          >
            <input
              id={includeQrId}
              type="checkbox"
              checked={includeQr}
              onChange={(event) => setIncludeQr(event.target.checked)}
              className="sr-control"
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
                      }}
                      className="sr-control"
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
