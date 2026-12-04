import { useCallback, useRef, useState } from 'react'
import { DeleteModal } from './components/DeleteModal'
import { Header } from './components/Header'
import { HeroHeader } from './components/HeroHeader'
import { InspectorSection } from './components/InspectorSection'
import { QrModal } from './components/QrModal'
import { RecentLinksSection } from './components/RecentLinksSection'
import { ShortenDeck, type DraftPreview } from './components/ShortenDeck'
import { SynthHorizon } from './components/SynthHorizon'
import { ToastRegion } from './components/ui/Toast'
import { API_BASE_URL, BoltApiError, deleteUrl, type ShortenResponse } from './lib/api'
import { useGoogleAuth } from './lib/auth'
import { extractHost } from './lib/format'
import {
  clearRecentLinks,
  loadRecentLinks,
  removeRecentLink,
  saveRecentLink,
  type StoredLink,
} from './lib/storage'
import { useTheme } from './lib/theme'
import { useToasts } from './lib/useToasts'

export default function App() {
  const { theme, toggleTheme } = useTheme()
  const urlInputRef = useRef<HTMLInputElement>(null)

  const [motionPaused, setMotionPaused] = useState(false)
  const [localLinks, setLocalLinks] = useState<StoredLink[]>(loadRecentLinks)
  const [ownedTotal, setOwnedTotal] = useState(0)
  const [ownedRefreshTick, setOwnedRefreshTick] = useState(0)
  const [latestResult, setLatestResult] = useState<ShortenResponse | null>(null)
  const [draftPreview, setDraftPreview] = useState<DraftPreview>({
    alias: '',
    ttlLabel: '301 Permanent',
    permanent: true,
  })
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
    pushToast('Signed out. Links created now will be anonymous.', 'info')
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
      pushToast(`Deactivated /${alias}`, 'info')
    } catch (err) {
      if (err instanceof BoltApiError && err.status === 401) {
        signOut()
        setDeleteAlias(null)
        pushToast('Authentication expired (401). Sign in with Google and try again.', 'error')
      } else if (err instanceof BoltApiError && err.status === 404) {
        setOwnedRefreshTick((t) => t + 1)
        setDeleteError(
          `Could not deactivate /${alias}. Either your account does not own it (anonymous and other users' links cannot be deleted) or it has already expired.`,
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
      <SynthHorizon theme={theme} paused={motionPaused} />

      <Header
        theme={theme}
        onToggleTheme={toggleTheme}
        motionPaused={motionPaused}
        onToggleMotion={() => setMotionPaused((prev) => !prev)}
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
          previewAlias={draftPreview.alias}
          previewTtlLabel={draftPreview.ttlLabel}
          previewPermanent={draftPreview.permanent}
          session={session}
          vaultCount={vaultCount}
        />

        <ShortenDeck
          urlInputRef={urlInputRef}
          latestResult={latestResult}
          session={session}
          getValidToken={getValidToken}
          onAuthInvalid={handleAuthInvalid}
          onDraftChange={setDraftPreview}
          onCreated={handleCreated}
          onOpenQr={setQrTarget}
          onNotify={pushToast}
        />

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
        <div className="mx-auto flex max-w-[1140px] flex-col items-start justify-between gap-3 px-4 py-5 font-mono text-xs sm:flex-row sm:items-center sm:px-6">
          <div className="flex flex-wrap items-center gap-2.5" style={{ color: 'var(--ink-muted)' }}>
            <span
              className="font-extrabold tracking-tight uppercase"
              style={{ fontFamily: 'var(--font-display)', color: 'var(--ink)' }}
            >
              BOLT
            </span>
            <span aria-hidden="true">/</span>
            <span>API: {extractHost(API_BASE_URL)}</span>
          </div>
          <a
            href="#top"
            className="transition-colors hover:text-[var(--solar)]"
            style={{ color: 'var(--ink-secondary)' }}
          >
            Back to top
          </a>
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
