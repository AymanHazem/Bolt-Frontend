import { useState } from 'react'
import { BoltApiError, downloadQrPng, getQrEndpointUrl, type ShortenResponse } from '../lib/api'
import { computeCompression, formatRedirectSummary } from '../lib/format'
import { Badge } from './ui/Badge'
import { Button } from './ui/Button'
import { CheckIcon, CopyIcon, DownloadIcon, ExternalIcon, QrIcon } from './ui/Icons'

interface ActiveResultStripProps {
  result: ShortenResponse
  onOpenQr: (link: ShortenResponse) => void
  onNotify: (message: string, tone: 'success' | 'error' | 'info') => void
}

export function ActiveResultStrip({ result, onOpenQr, onNotify }: ActiveResultStripProps) {
  const [copied, setCopied] = useState(false)
  const [qrExpanded, setQrExpanded] = useState(Boolean(result.qrCode))
  const [downloading, setDownloading] = useState(false)
  const [qrImageError, setQrImageError] = useState(false)

  const qrSrc = result.qrCode ?? getQrEndpointUrl(result.alias)
  const savingsPct = computeCompression(result.originalUrl, result.shortUrl)

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(result.shortUrl)
      setCopied(true)
      onNotify(`Copied ${result.shortUrl}`, 'success')
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      onNotify('Clipboard access was blocked by the browser. Copy the link manually.', 'error')
    }
  }

  const handleDownload = async () => {
    setDownloading(true)
    try {
      await downloadQrPng(result.alias)
      onNotify(`Downloaded bolt-${result.alias}.png`, 'success')
    } catch (err) {
      const msg =
        err instanceof BoltApiError ? err.message : 'Could not download QR PNG from Bolt API.'
      onNotify(msg, 'error')
    } finally {
      setDownloading(false)
    }
  }

  return (
    <div
      aria-label="Created short link"
      className="mint-flash border-t px-5 py-5 sm:px-6"
      style={{
        borderColor: 'var(--wire-strong)',
        backgroundColor: 'var(--bg-inset)',
      }}
    >
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={result.permanent ? 'teal' : 'amber'}>
              {formatRedirectSummary(result.permanent, result.expiresAt)}
            </Badge>
            {savingsPct !== null && (
              <Badge tone="neutral">{savingsPct}% shorter</Badge>
            )}
          </div>

          <a
            href={result.shortUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="block truncate font-mono text-lg font-semibold underline-offset-4 hover:underline"
            style={{ color: 'var(--solar)' }}
          >
            {result.shortUrl}
          </a>

          <p
            className="truncate font-mono text-xs"
            style={{ color: 'var(--ink-muted)' }}
            title={result.originalUrl}
          >
            Target: {result.originalUrl}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={handleCopy}
            style={{
              borderColor: copied ? 'var(--laser-border)' : 'var(--solar-border)',
              color: copied ? 'var(--laser)' : 'var(--solar)',
            }}
          >
            {copied ? <CheckIcon size={14} /> : <CopyIcon size={14} />}
            <span>{copied ? 'Copied' : 'Copy link'}</span>
          </Button>

          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              setQrImageError(false)
              setQrExpanded((prev) => !prev)
            }}
            aria-expanded={qrExpanded}
          >
            <QrIcon size={14} />
            <span>{qrExpanded ? 'Hide QR' : 'Show QR'}</span>
          </Button>

          <a
            href={result.shortUrl}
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
        </div>
      </div>

      {/* Smooth height reveal for inline QR stage */}
      <div className="collapse-panel" data-open={qrExpanded ? 'true' : 'false'}>
        <div>
          <div
            className="mt-4 flex flex-col items-start gap-4 border-t pt-4 sm:flex-row sm:items-center"
            style={{ borderColor: 'var(--wire)' }}
          >
            <button
              type="button"
              onClick={() => onOpenQr(result)}
              aria-label={`Open larger QR preview for /${result.alias}`}
              className="shrink-0 overflow-hidden rounded-[var(--radius-control)] border bg-white p-2.5 transition-transform hover:scale-[1.03]"
              style={{ borderColor: 'var(--wire-strong)' }}
            >
              {qrImageError ? (
                <div className="flex h-24 w-24 items-center justify-center text-center text-[11px] font-medium text-[#050A18]">
                  QR unavailable
                </div>
              ) : (
                <img
                  src={qrSrc}
                  alt={`QR code for ${result.shortUrl}`}
                  width={96}
                  height={96}
                  onError={() => setQrImageError(true)}
                  className="block h-24 w-24 object-contain"
                />
              )}
            </button>

            <div className="space-y-2">
              <p className="text-sm font-semibold" style={{ color: 'var(--ink)' }}>
                PNG QR code for{' '}
                <span className="font-mono" style={{ color: 'var(--solar)' }}>
                  /{result.alias}
                </span>
              </p>
              <p className="max-w-md text-xs leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
                Ready to scan or save as a sharp PNG image cached on the server.
              </p>
              <div className="flex flex-wrap items-center gap-2 pt-0.5">
                <Button
                  variant="secondary"
                  size="sm"
                  loading={downloading}
                  loadingLabel="Downloading..."
                  onClick={handleDownload}
                >
                  <DownloadIcon size={14} />
                  <span>Download PNG</span>
                </Button>
                <Button variant="ghost" size="sm" onClick={() => onOpenQr(result)}>
                  <span>Enlarge preview</span>
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
