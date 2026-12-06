import { useEffect, useState } from 'react'
import {
  ALIAS_REGEX,
  checkAliasAvailability,
  type AliasAvailabilityResponse,
} from './api'

export type AliasCheckState =
  | 'empty'
  | 'checking'
  | 'available'
  | 'taken'
  | 'invalid_format'
  | 'unchecked'

const DEBOUNCE_MS = 350

interface SettledEntry {
  key: string
  outcome: AliasAvailabilityResponse | 'error'
}

/**
 * Real-time custom alias validation + debounced GET /urls/availability?alias= check.
 * Short-circuits format checks locally before touching the network, delegates all
 * availability checks (both active and server-reserved aliases) to the backend as TAKEN,
 * and cancels superseded requests via AbortController.
 */
export function useAliasAvailability(rawAlias: string, refreshTick = 0): AliasCheckState {
  const trimmed = rawAlias.trim()
  const [settled, setSettled] = useState<SettledEntry | null>(null)

  const localState: 'empty' | 'invalid_format' | null = !trimmed
    ? 'empty'
    : !ALIAS_REGEX.test(trimmed)
      ? 'invalid_format'
      : null

  const requestKey = localState === null ? `${trimmed}:${refreshTick}` : null

  useEffect(() => {
    if (!requestKey) return
    const controller = new AbortController()

    const timer = window.setTimeout(() => {
      checkAliasAvailability(trimmed, controller.signal)
        .then((res) => {
          if (!controller.signal.aborted) {
            setSettled({ key: requestKey, outcome: res })
          }
        })
        .catch(() => {
          if (!controller.signal.aborted) {
            setSettled({ key: requestKey, outcome: 'error' })
          }
        })
    }, DEBOUNCE_MS)

    return () => {
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [requestKey, trimmed])

  if (localState !== null) {
    return localState
  }

  if (!settled || settled.key !== requestKey) {
    return 'checking'
  }

  if (settled.outcome === 'error') {
    return 'unchecked'
  }

  if (settled.outcome.available) {
    return 'available'
  }

  return settled.outcome.reason === 'INVALID_FORMAT' ? 'invalid_format' : 'taken'
}
