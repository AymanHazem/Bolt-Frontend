import { useCallback, useRef, useState } from 'react'

export type ToastTone = 'success' | 'error' | 'info'

export interface ToastItem {
  id: number
  message: string
  tone: ToastTone
}

function announceText(message: string): void {
  const doc = document as Document & { ariaNotify?: (text: string) => void }
  if (typeof doc.ariaNotify === 'function') {
    doc.ariaNotify(message)
  }
}

export function useToasts(suppressed = false) {
  const [toasts, setToasts] = useState<ToastItem[]>([])
  const [liveMessage, setLiveMessage] = useState('')
  const idCounter = useRef(1)

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((item) => item.id !== id))
  }, [])

  const pushToast = useCallback(
    (message: string, tone: ToastTone = 'info') => {
      if (suppressed) return
      const id = idCounter.current++
      setToasts((prev) => [...prev.slice(-2), { id, message, tone }])
      setLiveMessage(message)
      announceText(message)
    },
    [suppressed],
  )

  return { toasts, liveMessage, pushToast, dismissToast }
}
