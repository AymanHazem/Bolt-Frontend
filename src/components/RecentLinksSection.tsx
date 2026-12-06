import { useCallback, useEffect, useId, useMemo, useState } from 'react'
import {
  BoltApiError,
  getMyUrls,
  getUrlInfo,
  type PageMetadata,
  type ShortenResponse,
} from '../lib/api'
import type { AuthSession } from '../lib/auth'
import { computeCompression, formatRedirectSummary, formatShortDate, stripProtocol } from '../lib/format'
import type { StoredLink } from '../lib/storage'
import { Badge } from './ui/Badge'
import { Button } from './ui/Button'
import { Card } from './ui/Card'
import {
  AlertIcon,
  CheckIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  CloseIcon,
  CopyIcon,
  ExternalIcon,
  QrIcon,
  RefreshIcon,
  SearchIcon,
  SpinnerIcon,
  TrashIcon,
} from './ui/Icons'

interface RecentLinksSectionProps {
  session: AuthSession | null
  getValidToken: () => string | null
  onAuthInvalid: (reason: string) => void
  refreshTick: number
  onOwnedTotalChange: (total: number) => void
  localLinks: StoredLink[]
  onVerifiedLocal: (link: ShortenResponse) => void
  onOpenQr: (link: ShortenResponse) => void
  onRequestServerDelete: (alias: string) => void
  onRemoveLocal: (alias: string) => void
  onClearLocalHistory: () => void
  onFocusShortener: () => void
  onNotify: (message: string, tone: 'success' | 'error' | 'info') => void
}

const PAGE_SIZE = 10

export function RecentLinksSection({
  session,
  getValidToken,
  onAuthInvalid,
  refreshTick,
  onOwnedTotalChange,
  localLinks,
  onVerifiedLocal,
  onOpenQr,
  onRequestServerDelete,
  onRemoveLocal,
  onClearLocalHistory,
  onFocusShortener,
  onNotify,
}: RecentLinksSectionProps) {
  const searchInputId = useId()
  const localFilterId = useId()

  const [activeTab, setActiveTab] = useState<'owned' | 'local'>(session ? 'owned' : 'local')

  // Server-backed GET /urls/me state
  const [ownedSearchInput, setOwnedSearchInput] = useState('')
  const [debouncedQuery, setDebouncedQuery] = useState('')
  const [pageIndex, setPageIndex] = useState(0)
  const [ownedItems, setOwnedItems] = useState<ShortenResponse[]>([])
  const [pageMeta, setPageMeta] = useState<PageMetadata>({
    size: PAGE_SIZE,
    number: 0,
    totalElements: 0,
    totalPages: 0,
  })
  const [settledRequestKey, setSettledRequestKey] = useState<string | null>(null)
  const [ownedError, setOwnedError] = useState<string | null>(null)
  const [manualReload, setManualReload] = useState(0)

  // Local browser history state
  const [localFilter, setLocalFilter] = useState('')
  const [copiedKey, setCopiedKey] = useState<string | null>(null)
  const [verifyingAlias, setVerifyingAlias] = useState<string | null>(null)

  const currentRequestKey = session
    ? `${session.sub}:${debouncedQuery}:${pageIndex}:${refreshTick}:${manualReload}`
    : null
  const ownedLoading = Boolean(session && currentRequestKey !== settledRequestKey)

  // Debounce server search input
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQuery(ownedSearchInput.trim())
      setPageIndex(0)
    }, 260)
    return () => window.clearTimeout(timer)
  }, [ownedSearchInput])

  // Fetch GET /urls/me when authenticated
  useEffect(() => {
    if (!session || !currentRequestKey) return
    const token = getValidToken()
    if (!token) return

    const controller = new AbortController()

    getMyUrls(
      token,
      { q: debouncedQuery || undefined, page: pageIndex, size: PAGE_SIZE },
      controller.signal,
    )
      .then((res) => {
        if (controller.signal.aborted) return
        if (res.content.length === 0 && pageIndex > 0 && res.page.totalPages > 0) {
          setPageIndex(Math.max(0, res.page.totalPages - 1))
          return
        }
        setOwnedError(null)
        setOwnedItems(res.content)
        setPageMeta(res.page)
        setSettledRequestKey(currentRequestKey)
        if (!debouncedQuery) {
          onOwnedTotalChange(res.page.totalElements)
        }
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return
        setSettledRequestKey(currentRequestKey)
        if (err instanceof BoltApiError && err.status === 401) {
          onAuthInvalid('Your Google session expired. Sign in again to view your links.')
          return
        }
        setOwnedError(
          err instanceof BoltApiError
            ? err.message
            : 'Could not load your links from the Bolt API.',
        )
      })

    return () => controller.abort()
  }, [
    session,
    currentRequestKey,
    debouncedQuery,
    pageIndex,
    getValidToken,
    onAuthInvalid,
    onOwnedTotalChange,
  ])

  const filteredLocal = useMemo(() => {
    const q = localFilter.trim().toLowerCase()
    if (!q) return localLinks
    return localLinks.filter(
      (item) =>
        item.alias.toLowerCase().includes(q) ||
        item.shortUrl.toLowerCase().includes(q) ||
        item.originalUrl.toLowerCase().includes(q),
    )
  }, [localLinks, localFilter])

  const handleCopy = useCallback(
    async (key: string, shortUrl: string) => {
      try {
        await navigator.clipboard.writeText(shortUrl)
        setCopiedKey(key)
        onNotify(`Copied ${shortUrl}`, 'success')
        window.setTimeout(() => {
          setCopiedKey((cur) => (cur === key ? null : cur))
        }, 1800)
      } catch {
        onNotify('Clipboard access was blocked by the browser.', 'error')
      }
    },
    [onNotify],
  )

  const handleVerifyLocal = async (alias: string) => {
    setVerifyingAlias(alias)
    try {
      const fresh = await getUrlInfo(alias, false)
      onVerifiedLocal(fresh)
      onNotify(`/${alias} is active on the server.`, 'success')
    } catch (err) {
      if (err instanceof BoltApiError && err.status === 404) {
        onRemoveLocal(alias)
        onNotify(`/${alias} is no longer active and was removed from local history.`, 'info')
      } else {
        onNotify('Could not verify link status with the Bolt API.', 'error')
      }
    } finally {
      setVerifyingAlias(null)
    }
  }

  const showingOwned = Boolean(session && activeTab === 'owned')

  return (
    <section id="recent-links" aria-labelledby="recent-links-heading" className="space-y-3.5">
      {/* Header & mode switch */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2
              id="recent-links-heading"
              className="text-xl font-bold"
              style={{ color: 'var(--ink)' }}
            >
              {showingOwned ? 'My links' : 'Local history'}
            </h2>
            <Badge tone={showingOwned ? 'teal' : 'neutral'}>
              {showingOwned ? pageMeta.totalElements : localLinks.length}
            </Badge>
          </div>
          <p className="text-sm" style={{ color: 'var(--ink-secondary)' }}>
            {showingOwned
              ? 'Active links owned by your Google account, synced with GET /urls/me.'
              : 'Links saved in this browser for quick copy, QR download, and status checks.'}
          </p>
        </div>

        {/* When signed in, allow toggling between Cloud My Links and Browser Local scratchpad */}
        {session && (
          <div
            className="ttl-group shrink-0 flex-nowrap self-start whitespace-nowrap sm:self-auto"
            role="tablist"
            aria-label="Link source"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'owned'}
              onClick={() => setActiveTab('owned')}
              className="ttl-option"
              style={
                activeTab === 'owned'
                  ? {
                      backgroundColor: 'var(--laser)',
                      color: 'var(--laser-ink)',
                      fontWeight: 600,
                    }
                  : undefined
              }
            >
              My links ({pageMeta.totalElements})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'local'}
              onClick={() => setActiveTab('local')}
              className="ttl-option"
              style={
                activeTab === 'local'
                  ? {
                      backgroundColor: 'var(--laser)',
                      color: 'var(--laser-ink)',
                      fontWeight: 600,
                    }
                  : undefined
              }
            >
              Browser ({localLinks.length})
            </button>
          </div>
        )}
      </div>

      <Card>
        {showingOwned ? (
          /* ================= AUTHENTICATED CLOUD MY LINKS (GET /urls/me) ================= */
          <div>
            <div
              className="flex flex-col gap-2.5 border-b p-4 sm:flex-row sm:items-center"
              style={{
                borderColor: 'var(--wire)',
                backgroundColor: 'var(--bg-inset)',
              }}
            >
              <div className="bolt-field flex h-10 flex-1 items-center pl-3 pr-1">
                <label htmlFor={searchInputId} className="visually-hidden">
                  Search your owned links by partial alias or destination URL
                </label>
                <SearchIcon
                  size={14}
                  className="mr-2 shrink-0"
                  style={{ color: 'var(--ink-muted)' }}
                />
                <input
                  id={searchInputId}
                  type="search"
                  value={ownedSearchInput}
                  onChange={(event) => setOwnedSearchInput(event.target.value)}
                  placeholder="Search by partial alias or URL..."
                  className="bolt-input-raw h-10 w-full min-w-0 bg-transparent pr-2 font-mono text-xs text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:outline-none"
                />
                {ownedSearchInput.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setOwnedSearchInput('')
                      setDebouncedQuery('')
                      setPageIndex(0)
                    }}
                    aria-label="Clear owned links search"
                    className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[calc(var(--radius-control)-2px)] transition-colors hover:text-[var(--solar)]"
                    style={{ color: 'var(--ink-muted)' }}
                  >
                    <CloseIcon size={14} />
                  </button>
                )}
              </div>

              <Button
                variant="secondary"
                size="sm"
                disabled={ownedLoading}
                onClick={() => setManualReload((c) => c + 1)}
                aria-label="Refresh owned links"
                className="min-h-10"
              >
                <RefreshIcon size={14} className={ownedLoading ? 'bolt-spin' : ''} />
                <span>Refresh</span>
              </Button>
            </div>

            {ownedError ? (
              <div className="space-y-3 p-6 text-center">
                <div className="inline-flex items-center gap-2 text-sm" style={{ color: 'var(--rose)' }}>
                  <AlertIcon size={16} />
                  <span>{ownedError}</span>
                </div>
                <div>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setManualReload((c) => c + 1)}
                  >
                    Retry
                  </Button>
                </div>
              </div>
            ) : ownedLoading && ownedItems.length === 0 ? (
              <div
                className="flex items-center justify-center gap-2.5 px-6 py-14 text-sm"
                style={{ color: 'var(--ink-secondary)' }}
              >
                <SpinnerIcon size={16} />
                <span>Loading your links from Bolt...</span>
              </div>
            ) : ownedItems.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-3 px-6 py-14 text-center">
                {debouncedQuery ? (
                  <>
                    <p className="text-sm font-medium" style={{ color: 'var(--ink)' }}>
                      No owned links match "{debouncedQuery}"
                    </p>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => {
                        setOwnedSearchInput('')
                        setDebouncedQuery('')
                        setPageIndex(0)
                      }}
                    >
                      Clear search
                    </Button>
                  </>
                ) : (
                  <>
                    <p className="text-base font-semibold" style={{ color: 'var(--ink)' }}>
                      No owned links yet
                    </p>
                    <p
                      className="max-w-md text-sm leading-relaxed"
                      style={{ color: 'var(--ink-secondary)' }}
                    >
                      Shorten a URL while signed in to bind it to your Google account. Owned links
                      appear here and can be searched or deactivated from any device.
                    </p>
                    <Button
                      variant="secondary"
                      size="md"
                      onClick={onFocusShortener}
                      className="mt-1"
                    >
                      Shorten an owned link
                    </Button>
                  </>
                )}
              </div>
            ) : (
              <>
                <ul className="divide-y divide-[var(--wire)]">
                  {ownedItems.map((item) => {
                    const savedPct = computeCompression(item.originalUrl, item.shortUrl)
                    const copyId = `owned:${item.alias}`
                    return (
                      <li
                        key={item.alias}
                        className="flex flex-col gap-3.5 px-5 py-4 transition-colors hover:bg-[var(--bg-elevated)] sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="min-w-0 flex-1 space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <a
                              href={item.shortUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="truncate font-mono text-sm font-semibold underline-offset-4 hover:underline"
                              style={{ color: 'var(--solar)' }}
                              title={item.shortUrl}
                            >
                              {stripProtocol(item.shortUrl)}
                            </a>
                            <Badge tone={item.permanent ? 'teal' : 'amber'}>
                              {formatRedirectSummary(item.permanent, item.expiresAt)}
                            </Badge>
                            {savedPct !== null && (
                              <span
                                className="tabular-nums font-mono text-[11px]"
                                style={{ color: 'var(--ink-muted)' }}
                              >
                                -{savedPct}%
                              </span>
                            )}
                          </div>
                          <p
                            className="truncate font-mono text-xs"
                            style={{ color: 'var(--ink-secondary)' }}
                            title={item.originalUrl}
                          >
                            {item.originalUrl}
                          </p>
                          <p
                            className="tabular-nums font-mono text-[11px]"
                            style={{ color: 'var(--ink-muted)' }}
                          >
                            Created {formatShortDate(item.createdAt)}
                          </p>
                        </div>

                        <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => void handleCopy(copyId, item.shortUrl)}
                            aria-label={`Copy ${item.shortUrl}`}
                            title="Copy short URL"
                            className="min-h-10 sm:min-h-9"
                          >
                            {copiedKey === copyId ? (
                              <CheckIcon size={14} style={{ color: 'var(--laser)' }} />
                            ) : (
                              <CopyIcon size={14} />
                            )}
                            <span>{copiedKey === copyId ? 'Copied' : 'Copy'}</span>
                          </Button>

                          <Button
                            variant="secondary"
                            size="icon"
                            onClick={() => onOpenQr(item)}
                            aria-label={`Show QR code for /${item.alias}`}
                            title="Show QR code"
                            className="min-h-10 min-w-10 sm:min-h-9 sm:min-w-9"
                          >
                            <QrIcon size={15} />
                          </Button>

                          <a
                            href={item.shortUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`Open ${item.shortUrl}`}
                            title="Open short URL"
                            className="inline-flex min-h-10 min-w-10 items-center justify-center rounded-[var(--radius-control)] border transition-colors hover:border-[var(--wire-strong)] hover:bg-[var(--bg-elevated)] sm:min-h-9 sm:min-w-9"
                            style={{
                              borderColor: 'var(--wire)',
                              backgroundColor: 'var(--bg-deck)',
                              color: 'var(--ink)',
                            }}
                          >
                            <ExternalIcon size={15} />
                          </a>

                          <Button
                            variant="destructive-subtle"
                            size="icon"
                            onClick={() => onRequestServerDelete(item.alias)}
                            aria-label={`Deactivate /${item.alias}`}
                            title="Deactivate owned link on server"
                            className="min-h-10 min-w-10 sm:min-h-9 sm:min-w-9"
                          >
                            <TrashIcon size={15} />
                          </Button>
                        </div>
                      </li>
                    )
                  })}
                </ul>

                {pageMeta.totalPages > 1 && (
                  <div
                    className="tabular-nums flex items-center justify-between gap-3 border-t px-5 py-3 font-mono text-xs"
                    style={{
                      borderColor: 'var(--wire)',
                      backgroundColor: 'var(--bg-inset)',
                      color: 'var(--ink-secondary)',
                    }}
                  >
                    <span>
                      Page {pageMeta.number + 1} of {pageMeta.totalPages} ({pageMeta.totalElements}{' '}
                      total)
                    </span>
                    <div className="flex items-center gap-1.5">
                      <Button
                        variant="secondary"
                        size="sm"
                        disabled={pageMeta.number <= 0 || ownedLoading}
                        onClick={() => setPageIndex((p) => Math.max(0, p - 1))}
                        aria-label="Previous page"
                      >
                        <ChevronLeftIcon size={14} />
                        <span>Prev</span>
                      </Button>
                      <Button
                        variant="secondary"
                        size="sm"
                        disabled={pageMeta.number + 1 >= pageMeta.totalPages || ownedLoading}
                        onClick={() => setPageIndex((p) => p + 1)}
                        aria-label="Next page"
                      >
                        <span>Next</span>
                        <ChevronRightIcon size={14} />
                      </Button>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        ) : (
          /* ================= BROWSER LOCAL HISTORY (localStorage) ================= */
          <div>
            {!session && (
              <div
                className="flex flex-wrap items-center justify-between gap-2 border-b px-5 py-3 text-xs"
                style={{
                  borderColor: 'var(--wire)',
                  backgroundColor: 'var(--bg-inset)',
                  color: 'var(--ink-secondary)',
                }}
              >
                <span>
                  Guest links stay in this browser and cannot be deleted on the server. Sign in
                  with Google to own and manage links.
                </span>
              </div>
            )}

            {localLinks.length > 0 && (
              <div
                className="flex flex-wrap items-center justify-between gap-2.5 border-b px-5 py-3"
                style={{ borderColor: 'var(--wire)' }}
              >
                <div className="bolt-field flex h-9 flex-1 items-center pl-3 pr-1 sm:max-w-xs">
                  <label htmlFor={localFilterId} className="visually-hidden">
                    Search browser-saved links by partial alias or URL
                  </label>
                  <SearchIcon
                    size={14}
                    className="mr-2 shrink-0"
                    style={{ color: 'var(--ink-muted)' }}
                  />
                  <input
                    id={localFilterId}
                    type="search"
                    value={localFilter}
                    onChange={(event) => setLocalFilter(event.target.value)}
                    placeholder="Search local aliases or URLs..."
                    className="bolt-input-raw h-9 w-full min-w-0 bg-transparent pr-2 font-mono text-xs text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:outline-none"
                  />
                  {localFilter.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setLocalFilter('')}
                      aria-label="Clear local search"
                      className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[calc(var(--radius-control)-2px)] transition-colors hover:text-[var(--solar)]"
                      style={{ color: 'var(--ink-muted)' }}
                    >
                      <CloseIcon size={13} />
                    </button>
                  )}
                </div>

                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setLocalFilter('')
                    onClearLocalHistory()
                    onNotify('Cleared browser local history.', 'info')
                  }}
                >
                  Clear local list
                </Button>
              </div>
            )}

            {localLinks.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-3 px-6 py-14 text-center">
                <p className="text-base font-semibold" style={{ color: 'var(--ink)' }}>
                  No links saved in this browser yet
                </p>
                <p
                  className="max-w-md text-sm leading-relaxed"
                  style={{ color: 'var(--ink-secondary)' }}
                >
                  Links you shorten or inspect in this browser appear here for quick copy, QR
                  download, and active status verification.
                </p>
                <Button
                  variant="secondary"
                  size="md"
                  onClick={onFocusShortener}
                  className="mt-1"
                >
                  Create your first short link
                </Button>
              </div>
            ) : filteredLocal.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-3 px-6 py-10 text-center">
                <p className="text-sm font-medium" style={{ color: 'var(--ink)' }}>
                  No local links match "{localFilter.trim()}"
                </p>
                <Button variant="secondary" size="sm" onClick={() => setLocalFilter('')}>
                  Clear filter
                </Button>
              </div>
            ) : (
              <ul className="divide-y divide-[var(--wire)]">
                {filteredLocal.map((item) => {
                  const savedPct = computeCompression(item.originalUrl, item.shortUrl)
                  const copyId = `local:${item.alias}`
                  return (
                    <li
                      key={item.alias}
                      className="flex flex-col gap-3.5 px-5 py-4 transition-colors hover:bg-[var(--bg-elevated)] sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="min-w-0 flex-1 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <a
                            href={item.shortUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="truncate font-mono text-sm font-semibold underline-offset-4 hover:underline"
                            style={{ color: 'var(--solar)' }}
                            title={item.shortUrl}
                          >
                            {stripProtocol(item.shortUrl)}
                          </a>
                          <Badge tone={item.permanent ? 'teal' : 'amber'}>
                            {formatRedirectSummary(item.permanent, item.expiresAt)}
                          </Badge>
                          {savedPct !== null && (
                            <span
                              className="tabular-nums font-mono text-[11px]"
                              style={{ color: 'var(--ink-muted)' }}
                            >
                              -{savedPct}%
                            </span>
                          )}
                        </div>
                        <p
                          className="truncate font-mono text-xs"
                          style={{ color: 'var(--ink-secondary)' }}
                          title={item.originalUrl}
                        >
                          {item.originalUrl}
                        </p>
                      </div>

                      <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => void handleCopy(copyId, item.shortUrl)}
                          aria-label={`Copy ${item.shortUrl}`}
                          title="Copy short URL"
                          className="min-h-10 sm:min-h-9"
                        >
                          {copiedKey === copyId ? (
                            <CheckIcon size={14} style={{ color: 'var(--laser)' }} />
                          ) : (
                            <CopyIcon size={14} />
                          )}
                          <span>{copiedKey === copyId ? 'Copied' : 'Copy'}</span>
                        </Button>

                        <Button
                          variant="secondary"
                          size="icon"
                          onClick={() => onOpenQr(item)}
                          aria-label={`Show QR code for /${item.alias}`}
                          title="Show QR code"
                          className="min-h-10 min-w-10 sm:min-h-9 sm:min-w-9"
                        >
                          <QrIcon size={15} />
                        </Button>

                        <a
                          href={item.shortUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`Open ${item.shortUrl}`}
                          title="Open short URL"
                          className="inline-flex min-h-10 min-w-10 items-center justify-center rounded-[var(--radius-control)] border transition-colors hover:border-[var(--wire-strong)] hover:bg-[var(--bg-elevated)] sm:min-h-9 sm:min-w-9"
                          style={{
                            borderColor: 'var(--wire)',
                            backgroundColor: 'var(--bg-deck)',
                            color: 'var(--ink)',
                          }}
                        >
                          <ExternalIcon size={15} />
                        </a>

                        <Button
                          variant="secondary"
                          size="icon"
                          disabled={verifyingAlias === item.alias}
                          onClick={() => void handleVerifyLocal(item.alias)}
                          aria-label={`Verify server status for /${item.alias}`}
                          title="Verify active status on server"
                          className="min-h-10 min-w-10 sm:min-h-9 sm:min-w-9"
                        >
                          <RefreshIcon
                            size={15}
                            className={verifyingAlias === item.alias ? 'bolt-spin' : ''}
                          />
                        </Button>

                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => {
                            onRemoveLocal(item.alias)
                            onNotify(`Removed /${item.alias} from browser history.`, 'info')
                          }}
                          aria-label={`Remove /${item.alias} from browser history`}
                          title="Remove from browser history (does not deactivate on server)"
                          className="min-h-10 min-w-10 sm:min-h-9 sm:min-w-9"
                        >
                          <CloseIcon size={14} />
                        </Button>
                      </div>
                    </li>
                  )
                })}
              </ul>
            )}
          </div>
        )}
      </Card>
    </section>
  )
}
