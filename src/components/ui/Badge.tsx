import type { ReactNode } from 'react'

export type BadgeTone = 'teal' | 'amber' | 'rose' | 'neutral'

interface BadgeProps {
  tone?: BadgeTone
  className?: string
  children: ReactNode
}

const TONE_STYLES: Record<BadgeTone, { backgroundColor: string; borderColor: string; color: string }> = {
  teal: {
    backgroundColor: 'var(--laser-soft)',
    borderColor: 'var(--laser-border)',
    color: 'var(--laser)',
  },
  amber: {
    backgroundColor: 'var(--solar-soft)',
    borderColor: 'var(--solar-border)',
    color: 'var(--solar)',
  },
  rose: {
    backgroundColor: 'var(--rose-soft)',
    borderColor: 'var(--rose-border)',
    color: 'var(--rose)',
  },
  neutral: {
    backgroundColor: 'var(--bg-elevated)',
    borderColor: 'var(--wire)',
    color: 'var(--ink-secondary)',
  },
}

export function Badge({ tone = 'neutral', className = '', children }: BadgeProps) {
  return (
    <span
      className={`tabular-nums inline-flex items-center rounded-[var(--radius-sharp)] border px-2 py-0.5 font-mono text-[11px] font-medium whitespace-nowrap ${className}`.trim()}
      style={TONE_STYLES[tone]}
    >
      {children}
    </span>
  )
}
