import { useCallback, useRef, useState } from 'react'
import { DeleteModal } from './components/DeleteModal'
import { Header } from './components/Header'
import { HeroHeader } from './components/HeroHeader'
import { InspectorSection } from './components/InspectorSection'
import { QrModal } from './components/QrModal'
import { RecentLinksSection } from './components/RecentLinksSection'
import { ShortenDeck } from './components/ShortenDeck'
import { SynthHorizon } from './components/SynthHorizon'
import { GitHubIcon, LinkedInIcon } from './components/ui/Icons'
import { ToastRegion } from './components/ui/Toast'
import { BoltApiError, deleteUrl, type ShortenResponse } from './lib/api'
import { useGoogleAuth } from './lib/auth'
import {
  clearRecentLinks,
  loadRecentLinks,
  removeRecentLink,
  saveRecentLink,
  type StoredLink,
} from './lib/storage'
import type { AliasCheckState } from './lib/useAliasAvailability'
import { useToasts } from './lib/useToasts'

export default function App() {
  const urlInputRef = useRef<HTMLInputElement>(null)

  const [localLinks, setLocalLinks] = useState<StoredLink[]>(loadRecentLinks)
  const [ownedTotal, setOwnedTotal] = useState(0)
  const [ownedRefreshTick, setOwnedRefreshTick] = useState(0)
  const [availabilityTick, setAvailabilityTick] = useState(0)
  const [latestResult, setLatestResult] = useState<ShortenResponse | null>(null)
  const [previewAlias, setPreviewAlias] = useState('')
  const [aliasCheckState, setAliasCheckState] = useState<AliasCheckState>('empty')
  const [qrTarget, setQrTarget] = useState<ShortenResponse | null>(null)
  const [deleteAlias, setDeleteAlias] = useState<string | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)

  const modalOpen = Boolean(qrTarget || deleteAlias)
  const { toasts, liveMessage, pushToast, dismissToast } = useToasts(modalOpen)

  const handleSessionExpired = useCallback(() => {
    setOwnedTotal(0)
    pushToast('Your Google session expired. Sign in again to manage your links.', 'info')
  }, [pushToast])

  const { session, isAuthenticated, acceptCredential, signOut, getValidToken } =
    useGoogleAuth(handleSessionExpired)

  const handleSignedIn = useCallback(
    (idToken: string) => {
      const next = acceptCredential(idToken)
      if (next) {
        setOwnedRefreshTick((t) => t + 1)
        pushToast(`Signed in as ${next.email ?? next.name ?? 'Google user'}`, 'success')
      } else {
        pushToast('Received an expired or invalid Google ID token.', 'error')
      }
    },
    [acceptCredential, pushToast],
  )

  const handleSignOut = useCallback(() => {
    signOut()
    setOwnedTotal(0)
    setDeleteAlias(null)
    setDeleteError(null)
    pushToast('Signed out.', 'info')
  }, [signOut, pushToast])

  const handleAuthInvalid = useCallback(
    (reason: string) => {
      signOut()
      setOwnedTotal(0)
      pushToast(reason, 'error')
    },
    [signOut, pushToast],
  )

  const handleCreated = (result: ShortenResponse, owned: boolean) => {
    setLatestResult(result)
    setLocalLinks(saveRecentLink(result))
    setAvailabilityTick((t) => t + 1)
    if (owned) {
      setOwnedRefreshTick((t) => t + 1)
    }
  }

  const handleSavedOrVerifiedLocal = (link: ShortenResponse) => {
    setLocalLinks(saveRecentLink(link))
  }

  const handleRemoveLocal = (alias: string) => {
    setLocalLinks(removeRecentLink(alias))
    if (latestResult?.alias === alias) {
      setLatestResult(null)
    }
  }

  const handleConfirmDelete = async (alias: string) => {
    const token = getValidToken()
    if (!token) {
      setDeleteError('Your Google session expired. Close this dialog and sign in again.')
      return
    }

    setDeleting(true)
    setDeleteError(null)
    try {
      await deleteUrl(alias, token)
      setLocalLinks(removeRecentLink(alias))
      if (latestResult?.alias === alias) setLatestResult(null)
      if (qrTarget?.alias === alias) setQrTarget(null)
      setDeleteAlias(null)
      setOwnedRefreshTick((t) => t + 1)
      setAvailabilityTick((t) => t + 1)
      pushToast(`Deactivated /${alias}`, 'info')
    } catch (err) {
      if (err instanceof BoltApiError && err.status === 401) {
        signOut()
        setOwnedTotal(0)
        setDeleteAlias(null)
        pushToast('Authentication expired (401). Sign in with Google and try again.', 'error')
      } else if (err instanceof BoltApiError && err.status === 404) {
        setOwnedRefreshTick((t) => t + 1)
        setDeleteError(
          `Could not deactivate /${alias}. Either your account does not own it (guest and other users' links cannot be deleted) or it has already expired.`,
        )
      } else if (err instanceof BoltApiError) {
        setDeleteError(err.message)
      } else {
        setDeleteError('Cannot reach the Bolt API while deactivating this link.')
      }
    } finally {
      setDeleting(false)
    }
  }

  const handleFocusShortener = () => {
    urlInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    urlInputRef.current?.focus()
  }

  const vaultCount = isAuthenticated ? ownedTotal : localLinks.length

  return (
    <div id="top" className="relative flex min-h-screen flex-col">
      <SynthHorizon />

      <Header
        session={session}
        onSignedIn={handleSignedIn}
        onSignOut={handleSignOut}
        onAuthError={(msg) => pushToast(msg, 'error')}
        vaultCount={vaultCount}
      />

      <main
        id="main-content"
        className="relative z-10 mx-auto w-full max-w-[1140px] flex-1 space-y-10 px-4 pt-10 pb-20 sm:space-y-12 sm:px-6 sm:pt-14"
      >
        <HeroHeader
          previewAlias={previewAlias}
          aliasCheckState={aliasCheckState}
          session={session}
          vaultCount={vaultCount}
        >
          <ShortenDeck
            urlInputRef={urlInputRef}
            latestResult={latestResult}
            session={session}
            getValidToken={getValidToken}
            availabilityRefreshTick={availabilityTick}
            onAuthInvalid={handleAuthInvalid}
            onAliasPreviewChange={setPreviewAlias}
            onAvailabilityChange={setAliasCheckState}
            onCreated={handleCreated}
            onOpenQr={setQrTarget}
            onNotify={pushToast}
          />
        </HeroHeader>

        {/* Asymmetric 12-column operational split: Inspector (5) + Link Vault (7) */}
        <div className="enter-3 grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
          <div className="lg:col-span-5">
            <InspectorSection
              isAuthenticated={isAuthenticated}
              recentLinks={localLinks}
              onFound={handleSavedOrVerifiedLocal}
              onOpenQr={setQrTarget}
              onRequestDelete={(alias) => {
                setDeleteError(null)
                setDeleteAlias(alias)
              }}
              onNotify={pushToast}
            />
          </div>

          <div className="lg:col-span-7">
            <RecentLinksSection
              key={session?.sub ?? 'guest'}
              session={session}
              getValidToken={getValidToken}
              onAuthInvalid={handleAuthInvalid}
              refreshTick={ownedRefreshTick}
              onOwnedTotalChange={setOwnedTotal}
              localLinks={localLinks}
              onVerifiedLocal={handleSavedOrVerifiedLocal}
              onOpenQr={setQrTarget}
              onRequestServerDelete={(alias) => {
                setDeleteError(null)
                setDeleteAlias(alias)
              }}
              onRemoveLocal={handleRemoveLocal}
              onClearLocalHistory={() => setLocalLinks(clearRecentLinks())}
              onFocusShortener={handleFocusShortener}
              onNotify={pushToast}
            />
          </div>
        </div>
      </main>

      <footer
        className="relative z-10 border-t"
        style={{
          borderColor: 'var(--wire)',
          backgroundColor: 'var(--bg-night)',
        }}
      >
        <div className="mx-auto flex max-w-[1140px] flex-col gap-3 px-4 py-5 font-mono text-xs sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="flex items-center gap-3">
            <span
              className="font-extrabold tracking-tight uppercase"
              style={{ fontFamily: 'var(--font-display)', color: 'var(--ink)' }}
            >
              BOLT
            </span>
            <span aria-hidden="true" style={{ color: 'var(--wire-strong)' }}>
              |
            </span>
            <span style={{ color: 'var(--ink-muted)' }}>Built by Ayman Hazem</span>
          </div>

          <nav aria-label="Footer links" className="flex flex-wrap items-center gap-2">
            <a
              href="https://github.com/AymanHazem"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-9 items-center gap-1.5 rounded-[var(--radius-control)] border px-3 transition-colors hover:border-[var(--solar-border)] hover:text-[var(--solar)]"
              style={{
                borderColor: 'var(--wire)',
                backgroundColor: 'var(--bg-deck)',
                color: 'var(--ink-secondary)',
              }}
            >
              <GitHubIcon size={14} />
              <span>GitHub</span>
            </a>
            <a
              href="https://www.linkedin.com/in/ayman-hazem/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-9 items-center gap-1.5 rounded-[var(--radius-control)] border px-3 transition-colors hover:border-[var(--laser-border)] hover:text-[var(--laser)]"
              style={{
                borderColor: 'var(--wire)',
                backgroundColor: 'var(--bg-deck)',
                color: 'var(--ink-secondary)',
              }}
            >
              <LinkedInIcon size={14} />
              <span>LinkedIn</span>
            </a>
            <a
              href="#top"
              className="inline-flex min-h-9 items-center px-2 transition-colors hover:text-[var(--solar)]"
              style={{ color: 'var(--ink-secondary)' }}
            >
              Back to top
            </a>
          </nav>
        </div>
      </footer>

      <QrModal link={qrTarget} onClose={() => setQrTarget(null)} />

      <DeleteModal
        alias={deleteAlias}
        deleting={deleting}
        error={deleteError}
        onConfirm={handleConfirmDelete}
        onCancel={() => {
          setDeleteError(null)
          setDeleteAlias(null)
        }}
      />

      <ToastRegion toasts={toasts} liveMessage={liveMessage} onDismiss={dismissToast} />
    </div>
  )
}
