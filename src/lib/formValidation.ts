import { useEffect } from 'react'

/**
 * Keeps aria-invalid and aria-describedby synchronized with native :user-invalid
 * so screen readers receive error feedback only after interaction or failed submit,
 * and announces field errors via a single polite live region.
 */
export function useAccessibleValidation(formRef: React.RefObject<HTMLFormElement | null>) {
  useEffect(() => {
    const form = formRef.current
    if (!form) return

    const supportsUserInvalid =
      typeof CSS !== 'undefined' && CSS.supports?.('selector(:user-invalid)')

    const announcer = document.createElement('div')
    announcer.setAttribute('aria-live', 'polite')
    announcer.className = 'visually-hidden'
    document.body.append(announcer)

    let announceTimer: number | undefined
    let announcedField: HTMLElement | null = null
    const flagged = new WeakSet<Element>()
    const announced = new WeakSet<Element>()
    const dirtyState = new WeakMap<Element, { interacted: boolean; blurred: boolean }>()

    const linkError = (el: HTMLElement, shown: boolean) => {
      const errorId = el.dataset.error
      if (!errorId) return
      const ids = (el.getAttribute('aria-describedby') || '')
        .split(/\s+/)
        .filter((id) => id && id !== errorId)
      if (shown) ids.push(errorId)
      if (ids.length) el.setAttribute('aria-describedby', ids.join(' '))
      else el.removeAttribute('aria-describedby')
    }

    const announceError = (el: HTMLElement) => {
      const errorId = el.dataset.error
      if (!errorId) return
      const errorNode = document.getElementById(errorId)
      if (!errorNode) return
      const text = errorNode.textContent?.replace(/\s+/g, ' ').trim()
      if (!text) return
      window.clearTimeout(announceTimer)
      announcer.textContent = ''
      announcedField = el
      announceTimer = window.setTimeout(() => {
        announcer.textContent = text
      }, 500)
    }

    const syncAria = (el: EventTarget | null, announce = false) => {
      if (!(el instanceof HTMLInputElement || el instanceof HTMLSelectElement)) return

      const invalid = supportsUserInvalid
        ? el.matches(':user-invalid')
        : el.classList.contains('user-invalid-fallback')

      if (invalid) {
        if (announce && !announced.has(el)) {
          announceError(el)
          announced.add(el)
        }
        el.setAttribute('aria-invalid', 'true')
        linkError(el, true)
        flagged.add(el)
      } else if (flagged.has(el) || el.getAttribute('aria-invalid') !== 'true') {
        el.setAttribute('aria-invalid', 'false')
        linkError(el, false)
        flagged.delete(el)
        announced.delete(el)
        if (announcedField === el) {
          window.clearTimeout(announceTimer)
          announcer.textContent = ''
        }
      }
    }

    const updateFallback = (el: HTMLInputElement | HTMLSelectElement) => {
      if (supportsUserInvalid) return
      const isValid = el.validity.valid
      el.classList.toggle('user-invalid-fallback', !isValid)
    }

    form.querySelectorAll('input, select').forEach((el) => {
      if (!el.hasAttribute('aria-invalid')) el.setAttribute('aria-invalid', 'false')
    })

    const onBlur = (e: Event) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) {
        const state = dirtyState.get(e.target) ?? { interacted: false, blurred: false }
        state.blurred = true
        dirtyState.set(e.target, state)
        if (state.interacted) updateFallback(e.target)
      }
      syncAria(e.target, true)
    }

    const onInput = (e: Event) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) {
        const state = dirtyState.get(e.target) ?? { interacted: false, blurred: false }
        state.interacted = true
        dirtyState.set(e.target, state)
        if (state.blurred) updateFallback(e.target)
        if (e.target.hasAttribute('aria-invalid')) syncAria(e.target, false)
      }
    }

    const onInvalid = (e: Event) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) {
        dirtyState.set(e.target, { interacted: true, blurred: true })
        updateFallback(e.target)
        announced.add(e.target)
        syncAria(e.target, false)
      }
    }

    const onReset = () => {
      window.setTimeout(() => {
        form.querySelectorAll('input, select').forEach((el) => {
          el.classList.remove('user-invalid-fallback')
          dirtyState.delete(el)
          syncAria(el, false)
        })
      })
    }

    form.addEventListener('blur', onBlur, true)
    form.addEventListener('input', onInput)
    form.addEventListener('invalid', onInvalid, true)
    form.addEventListener('reset', onReset, true)

    return () => {
      window.clearTimeout(announceTimer)
      announcer.remove()
      form.removeEventListener('blur', onBlur, true)
      form.removeEventListener('input', onInput)
      form.removeEventListener('invalid', onInvalid, true)
      form.removeEventListener('reset', onReset, true)
    }
  }, [formRef])
}
