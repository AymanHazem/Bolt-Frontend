import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { SpinnerIcon } from './Icons'

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'destructive' | 'destructive-subtle'
export type ButtonSize = 'sm' | 'md' | 'lg' | 'icon'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  size?: ButtonSize
  loading?: boolean
  loadingLabel?: string
  children?: ReactNode
}

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'min-h-9 px-3 text-xs gap-1.5',
  md: 'min-h-10 px-4 text-sm gap-2',
  lg: 'min-h-11 px-5 text-sm gap-2',
  icon: 'min-h-10 min-w-10 p-0',
}

export function Button({
  variant = 'secondary',
  size = 'md',
  loading = false,
  loadingLabel,
  disabled,
  type = 'button',
  className = '',
  style,
  children,
  ...rest
}: ButtonProps) {
  const isDisabled = Boolean(disabled || loading)

  const variantClass =
    variant === 'primary'
      ? 'btn-primary-solar font-semibold tracking-wide'
      : variant === 'secondary'
        ? 'border transition-colors hover:bg-[var(--bg-elevated)] hover:border-[var(--wire-strong)] active:translate-y-px'
        : variant === 'ghost'
          ? 'border border-transparent transition-colors hover:bg-[var(--bg-elevated)] hover:text-[var(--ink)]'
          : variant === 'destructive'
            ? 'border border-transparent font-semibold transition-colors hover:bg-[var(--rose-solid-hover)] active:translate-y-px'
            : 'border transition-colors hover:bg-[var(--rose-soft)] hover:border-[var(--rose)] active:translate-y-px'

  const variantStyle =
    variant === 'secondary'
      ? {
          backgroundColor: 'var(--bg-deck)',
          borderColor: 'var(--wire)',
          color: 'var(--ink)',
        }
      : variant === 'ghost'
        ? {
            backgroundColor: 'transparent',
            color: 'var(--ink-secondary)',
          }
        : variant === 'destructive'
          ? {
              backgroundColor: 'var(--rose-solid)',
              color: 'var(--rose-ink)',
            }
          : variant === 'destructive-subtle'
            ? {
                backgroundColor: 'var(--rose-soft)',
                borderColor: 'var(--rose-border)',
                color: 'var(--rose)',
              }
            : undefined

  return (
    <button
      type={type}
      disabled={isDisabled}
      aria-busy={loading || undefined}
      className={`inline-flex shrink-0 items-center justify-center rounded-[var(--radius-control)] font-medium disabled:opacity-55 ${SIZE_CLASSES[size]} ${variantClass} ${className}`.trim()}
      style={{ ...variantStyle, ...style }}
      {...rest}
    >
      {loading ? (
        <>
          <SpinnerIcon size={15} />
          {loadingLabel ? <span>{loadingLabel}</span> : children}
        </>
      ) : (
        children
      )}
    </button>
  )
}
