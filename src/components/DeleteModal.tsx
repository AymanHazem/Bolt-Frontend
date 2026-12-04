import { Button } from './ui/Button'
import { AlertIcon } from './ui/Icons'
import { Modal } from './ui/Modal'

interface DeleteModalProps {
  alias: string | null
  deleting: boolean
  error: string | null
  onConfirm: (alias: string) => void
  onCancel: () => void
}

export function DeleteModal({
  alias,
  deleting,
  error,
  onConfirm,
  onCancel,
}: DeleteModalProps) {
  return (
    <Modal
      open={Boolean(alias)}
      title={alias ? `Deactivate /${alias}?` : 'Deactivate link'}
      closeLabel="Close deactivation confirmation"
      lightDismiss={!deleting}
      onClose={onCancel}
    >
      {alias && (
        <div className="space-y-5">
          <div className="flex items-start gap-3">
            <div
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--radius-sharp)] border"
              style={{
                borderColor: 'var(--rose-border)',
                backgroundColor: 'var(--rose-soft)',
                color: 'var(--rose)',
              }}
              aria-hidden="true"
            >
              <AlertIcon size={18} />
            </div>
            <p className="text-sm leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
              This sends an authenticated <code className="font-mono text-xs">DELETE /urls/{alias}</code>{' '}
              request. If your Google account owns this link, Bolt deactivates it in MongoDB and
              evicts its redirect and QR caches from Redis immediately.
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-[var(--radius-control)] border px-3 py-2.5 text-xs"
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

          <div className="flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
            <form method="dialog">
              <Button
                type="submit"
                value="cancel"
                variant="secondary"
                size="md"
                autoFocus
                disabled={deleting}
                className="w-full sm:w-auto"
              >
                Cancel
              </Button>
            </form>

            <Button
              variant="destructive"
              size="md"
              loading={deleting}
              loadingLabel="Deactivating..."
              onClick={() => onConfirm(alias)}
              className="w-full sm:w-auto"
            >
              Deactivate link
            </Button>
          </div>
        </div>
      )}
    </Modal>
  )
}
