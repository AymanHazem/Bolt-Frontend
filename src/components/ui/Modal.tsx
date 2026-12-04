import { useEffect, useId, useRef, type ReactNode } from 'react'
import { CloseIcon } from './Icons'

interface ModalProps {
  open: boolean
  title: string
  closeLabel?: string
  lightDismiss?: boolean
  onClose: () => void
  children: ReactNode
}

/**
 * Native <dialog> modal wrapper with scroll containment, Escape handling,
 * and pointerdown/pointerup light-dismiss fallback for Safari.
 */
export function Modal({
  open,
  title,
  closeLabel = 'Close dialog',
  lightDismiss = true,
  onClose,
  children,
}: ModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const titleId = useId()

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    if (open && !dialog.open) {
      dialog.showModal()
    } else if (!open && dialog.open) {
      dialog.close()
    }
  }, [open])

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog || !lightDismiss || 'closedBy' in HTMLDialogElement.prototype) return

    let pressedOutside = false
    const isOutside = (event: PointerEvent) => {
      const rect = dialog.getBoundingClientRect()
      return (
        event.clientX < rect.left ||
        event.clientX > rect.right ||
        event.clientY < rect.top ||
        event.clientY > rect.bottom
      )
    }

    const onPointerDown = (event: PointerEvent) => {
      pressedOutside = isOutside(event)
    }

    const onPointerUp = (event: PointerEvent) => {
      if (pressedOutside && isOutside(event)) {
        dialog.close()
      }
    }

    dialog.addEventListener('pointerdown', onPointerDown)
    dialog.addEventListener('pointerup', onPointerUp)
    return () => {
      dialog.removeEventListener('pointerdown', onPointerDown)
      dialog.removeEventListener('pointerup', onPointerUp)
    }
  }, [lightDismiss])

  const handleClose = () => {
    if (dialogRef.current) {
      dialogRef.current.returnValue = ''
    }
    onClose()
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onClose={handleClose}
      className="bolt-dialog"
      {...({ closedby: lightDismiss ? 'any' : 'closerequest' } as Record<string, string>)}
    >
      {open && (
        <div>
          <div className="sunset-bar" aria-hidden="true" />
          <div
            className="flex items-center justify-between gap-3 border-b px-5 py-4"
            style={{ borderColor: 'var(--wire)' }}
          >
            <h1 id={titleId} className="truncate font-mono text-base font-semibold">
              {title}
            </h1>
            <form method="dialog">
              <button
                type="submit"
                value="close"
                aria-label={closeLabel}
                className="inline-flex h-10 w-10 items-center justify-center rounded-[var(--radius-control)] border transition-colors hover:border-[var(--wire-strong)] hover:bg-[var(--bg-elevated)]"
                style={{
                  borderColor: 'var(--wire)',
                  backgroundColor: 'var(--bg-inset)',
                  color: 'var(--ink)',
                }}
              >
                <CloseIcon size={16} />
              </button>
            </form>
          </div>
          <div className="p-5 sm:p-6">{children}</div>
        </div>
      )}
    </dialog>
  )
}
