import { useCallback, useEffect, useRef } from 'react'
import type { ToastItem } from '../../lib/useToasts'
import { AlertIcon, CheckIcon, CloseIcon } from './Icons'

const AUTO_DISMISS_MS = 4500

interface ToastCardProps {
  toast: ToastItem
  onDismiss: (id: number) => void
}

function ToastCard({ toast, onDismiss }: ToastCardProps) {
  const pausedRef = useRef(false)
  const timerRef = useRef<number | undefined>(undefined)

  const scheduleDismiss = useCallback(() => {
    window.clearTimeout(timerRef.current)
    timerRef.current = window.setTimeout(() => {
      if (!pausedRef.current) {
        onDismiss(toast.id)
      }
    }, AUTO_DISMISS_MS)
  }, [onDismiss, toast.id])

  useEffect(() => {
    scheduleDismiss()
    return () => window.clearTimeout(timerRef.current)
  }, [scheduleDismiss])

  const toneBorder =
    toast.tone === 'success'
      ? 'var(--laser-border)'
      : toast.tone === 'error'
        ? 'var(--rose-border)'
        : 'var(--wire-strong)'

  const toneIconColor =
    toast.tone === 'success'
      ? 'var(--laser)'
      : toast.tone === 'error'
        ? 'var(--rose)'
        : 'var(--solar)'

  return (
    <div
      onMouseEnter={() => {
        pausedRef.current = true
        window.clearTimeout(timerRef.current)
      }}
      onMouseLeave={() => {
        pausedRef.current = false
        scheduleDismiss()
      }}
      onFocus={() => {
        pausedRef.current = true
        window.clearTimeout(timerRef.current)
      }}
      onBlur={() => {
        pausedRef.current = false
        scheduleDismiss()
      }}
      className="flex items-start gap-3 rounded-[var(--radius-control)] border px-3.5 py-3 text-sm"
      style={{
        backgroundColor: 'var(--bg-deck)',
        borderColor: toneBorder,
        color: 'var(--ink)',
        boxShadow: 'var(--shadow-toast)',
      }}
    >
      <span className="mt-0.5 shrink-0" style={{ color: toneIconColor }}>
        {toast.tone === 'error' ? <AlertIcon size={16} /> : <CheckIcon size={16} />}
      </span>
      <p className="min-w-0 flex-1 leading-snug">{toast.message}</p>
      <button
        type="button"
        onClick={() => onDismiss(toast.id)}
        aria-label="Dismiss notification"
        className="-mr-1 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--radius-sharp)] transition-colors hover:bg-[var(--bg-elevated)]"
        style={{ color: 'var(--ink-muted)' }}
      >
        <CloseIcon size={14} />
      </button>
    </div>
  )
}

interface ToastRegionProps {
  toasts: ToastItem[]
  liveMessage: string
  onDismiss: (id: number) => void
}

export function ToastRegion({ toasts, liveMessage, onDismiss }: ToastRegionProps) {
  return (
    <>
      <div aria-live="polite" aria-atomic="true" className="visually-hidden">
        {liveMessage}
      </div>

      {toasts.length > 0 && (
        <div
          role="region"
          aria-label="Notifications"
          className="fixed right-4 bottom-4 left-4 z-50 flex flex-col gap-2 sm:left-auto sm:w-96"
        >
          {toasts.map((toast) => (
            <ToastCard key={toast.id} toast={toast} onDismiss={onDismiss} />
          ))}
        </div>
      )}
    </>
  )
}
