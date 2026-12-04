import type { InputHTMLAttributes, ReactNode, Ref } from 'react'
import { AlertIcon, CloseIcon } from './Icons'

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
  clearable = false,
  onClear,
  clearLabel = 'Clear input',
  mono = false,
  value,
  className = '',
  ...rest
}: InputProps) {
  const hasValue = typeof value === 'string' ? value.length > 0 : Boolean(value)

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
        <p
          id={hintId}
          className="mb-1.5 text-xs"
          style={{ color: 'var(--ink-muted)' }}
        >
          {hint}
        </p>
      )}

      <div className="bolt-field flex min-h-11 items-center overflow-hidden">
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
          aria-describedby={hintId}
          data-error={errorId}
          className={`bolt-input-raw h-11 w-full min-w-0 bg-transparent px-3 text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:outline-none ${mono ? 'font-mono' : ''} ${className}`.trim()}
          {...rest}
        />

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

      {errorId && errorText && (
        <div id={errorId} className="field-error-msg">
          <AlertIcon size={14} className="mt-0.5 shrink-0" />
          <span>{errorText}</span>
        </div>
      )}
    </div>
  )
}
