import type { InputHTMLAttributes, ReactNode, Ref } from 'react'
import { AlertIcon, CloseIcon } from './Icons'

interface LiveStatusMessage {
  id: string
  text: string
  tone: 'teal' | 'rose' | 'muted'
}

interface InputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'prefix'> {
  id: string
  ref?: Ref<HTMLInputElement>
  label: string
  hideLabel?: boolean
  hint?: string
  hintId?: string
  errorText?: string
  errorId?: string
  prefix?: ReactNode
  suffix?: ReactNode
  statusBorder?: 'default' | 'valid' | 'invalid'
  liveStatus?: LiveStatusMessage | null
  clearable?: boolean
  onClear?: () => void
  clearLabel?: string
  mono?: boolean
}

export function Input({
  id,
  ref,
  label,
  hideLabel = false,
  hint,
  hintId,
  errorText,
  errorId,
  prefix,
  suffix,
  statusBorder = 'default',
  liveStatus = null,
  clearable = false,
  onClear,
  clearLabel = 'Clear input',
  mono = false,
  value,
  className = '',
  ...rest
}: InputProps) {
  const hasValue = typeof value === 'string' ? value.length > 0 : Boolean(value)

  const describedByIds = [hintId, liveStatus?.id].filter(Boolean).join(' ') || undefined

  const borderOverride =
    statusBorder === 'valid'
      ? { borderColor: 'var(--laser-border)' }
      : statusBorder === 'invalid'
        ? { borderColor: 'var(--rose-border)' }
        : undefined

  const liveToneColor =
    liveStatus?.tone === 'teal'
      ? 'var(--laser)'
      : liveStatus?.tone === 'rose'
        ? 'var(--rose)'
        : 'var(--ink-muted)'

  return (
    <div className="bolt-field-group">
      <label
        htmlFor={id}
        className={
          hideLabel
            ? 'visually-hidden'
            : 'mb-1.5 flex items-baseline justify-between gap-2 text-xs font-semibold tracking-wide uppercase'
        }
        style={hideLabel ? undefined : { color: 'var(--ink-secondary)' }}
      >
        <span>{label}</span>
      </label>

      {hint && (
        <p id={hintId} className="mb-1.5 text-xs" style={{ color: 'var(--ink-muted)' }}>
          {hint}
        </p>
      )}

      <div className="bolt-field flex min-h-11 items-center overflow-hidden" style={borderOverride}>
        {prefix && (
          <span
            className="flex shrink-0 items-center self-stretch border-r px-3 font-mono text-xs select-none"
            style={{
              borderColor: 'var(--wire)',
              backgroundColor: 'var(--bg-elevated)',
              color: 'var(--ink-muted)',
            }}
          >
            {prefix}
          </span>
        )}

        <input
          id={id}
          ref={ref}
          value={value}
          aria-describedby={describedByIds}
          data-error={errorId}
          className={`bolt-input-raw h-11 w-full min-w-0 bg-transparent px-3 text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:outline-none ${mono ? 'font-mono' : ''} ${className}`.trim()}
          {...rest}
        />

        {suffix && (
          <span
            className={`flex shrink-0 items-center select-none ${
              clearable && hasValue && onClear ? 'pr-1' : 'pr-3'
            }`}
          >
            {suffix}
          </span>
        )}

        {clearable && hasValue && onClear && (
          <button
            type="button"
            onClick={onClear}
            aria-label={clearLabel}
            className="inline-flex h-11 w-10 shrink-0 items-center justify-center transition-colors hover:text-[var(--solar)]"
            style={{ color: 'var(--ink-muted)' }}
          >
            <CloseIcon size={15} />
          </button>
        )}
      </div>

      {liveStatus ? (
        <p
          id={liveStatus.id}
          aria-live="polite"
          className="mt-1.5 flex items-center gap-1.5 font-mono text-xs"
          style={{ color: liveToneColor }}
        >
          <span>{liveStatus.text}</span>
        </p>
      ) : (
        errorId &&
        errorText && (
          <div id={errorId} className="field-error-msg">
            <AlertIcon size={14} className="mt-0.5 shrink-0" />
            <span>{errorText}</span>
          </div>
        )
      )}
    </div>
  )
}
