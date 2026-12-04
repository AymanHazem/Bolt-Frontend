import { useState } from 'react'
import { BoltApiError, downloadQrPng, getQrEndpointUrl, type ShortenResponse } from '../lib/api'
import { formatRedirectSummary } from '../lib/format'
import { Badge } from './ui/Badge'
import { Button } from './ui/Button'
import { AlertIcon, CheckIcon, CopyIcon, DownloadIcon } from './ui/Icons'
import { Modal } from './ui/Modal'

interface QrModalProps {
  link: ShortenResponse | null
  onClose: () => void
}

export function QrModal({ link, onClose }: QrModalProps) {
  const [copied, setCopied] = useState(false)
  const [downloading, setDownloading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [imgFailed, setImgFailed] = useState(false)

  const handleClose = () => {
    setCopied(false)
    setError(null)
    setImgFailed(false)
    onClose()
  }

  const handleCopy = async () => {
    if (!link) return
    setError(null)
    try {
      await navigator.clipboard.writeText(link.shortUrl)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      setError('Clipboard access was blocked by the browser. Copy the URL below manually.')
    }
  }

  const handleDownload = async () => {
    if (!link) return
    setDownloading(true)
    setError(null)
    try {
      await downloadQrPng(link.alias)
    } catch (err) {
      setError(
        err instanceof BoltApiError
          ? err.message
          : 'Could not download QR PNG from Bolt API.',
      )
    } finally {
      setDownloading(false)
    }
  }

  return (
    <Modal
      open={Boolean(link)}
      title={link ? `/${link.alias}` : 'QR code'}
      closeLabel="Close QR code preview"
      onClose={handleClose}
    >
      {link && (
        <div className="space-y-5">
          <div className="flex flex-col items-center gap-3">
            {/* Solid white quiet zone guarantees scanner contrast in both Dark and Light themes */}
            <div
              className="rounded-[var(--radius-sharp)] border bg-white p-4"
              style={{ borderColor: 'var(--wire-strong)' }}
            >
              {imgFailed ? (
                <div className="flex h-[220px] w-[220px] flex-col items-center justify-center gap-2 text-center text-xs text-[#15141B]">
                  <AlertIcon size={20} />
                  <span>QR PNG could not be loaded. The alias may have expired or been deleted.</span>
                </div>
              ) : (
                <img
                  key={link.alias}
                  src={link.qrCode ?? getQrEndpointUrl(link.alias)}
                  alt={`QR code for ${link.shortUrl}`}
                  width={220}
                  height={220}
                  onError={() => setImgFailed(true)}
                  className="block h-[220px] w-[220px] object-contain"
                />
              )}
            </div>

            <div className="flex flex-col items-center gap-1.5 text-center">
              <Badge tone={link.permanent ? 'teal' : 'amber'}>
                {formatRedirectSummary(link.permanent, link.expiresAt)}
              </Badge>
              <p
                className="max-w-full break-all font-mono text-xs"
                style={{ color: 'var(--ink-secondary)' }}
              >
                {link.shortUrl}
              </p>
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-[var(--radius-sharp)] border px-3 py-2 text-xs"
              style={{
                borderColor: 'var(--rose-border)',
                backgroundColor: 'var(--rose-soft)',
                color: 'var(--rose)',
              }}
            >
              <AlertIcon size={14} className="mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex flex-col gap-2.5 sm:flex-row">
            <Button variant="secondary" size="md" onClick={handleCopy} className="flex-1">
              {copied ? <CheckIcon size={15} /> : <CopyIcon size={15} />}
              <span>{copied ? 'Copied URL' : 'Copy short URL'}</span>
            </Button>

            <Button
              variant="primary"
              size="md"
              loading={downloading}
              loadingLabel="Downloading..."
              onClick={handleDownload}
              className="flex-1"
            >
              <DownloadIcon size={15} />
              <span>Download PNG</span>
            </Button>
          </div>
        </div>
      )}
    </Modal>
  )
}
