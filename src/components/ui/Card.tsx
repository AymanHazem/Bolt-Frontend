import { useCallback, type HTMLAttributes, type PointerEvent, type ReactNode } from 'react'

interface CardProps extends HTMLAttributes<HTMLElement> {
  as?: 'section' | 'div' | 'article'
  variant?: 'deck' | 'recessed'
  sunsetBar?: boolean
  interactiveSpotlight?: boolean
  children: ReactNode
}

export function Card({
  as = 'div',
  variant = 'deck',
  sunsetBar = false,
  interactiveSpotlight = true,
  className = '',
  style,
  onPointerMove,
  children,
  ...rest
}: CardProps) {
  const Tag = as

  const handlePointerMove = useCallback(
    (event: PointerEvent<HTMLElement>) => {
      if (interactiveSpotlight && variant === 'deck') {
        const rect = event.currentTarget.getBoundingClientRect()
        event.currentTarget.style.setProperty('--mx', `${event.clientX - rect.left}px`)
        event.currentTarget.style.setProperty('--my', `${event.clientY - rect.top}px`)
      }
      onPointerMove?.(event)
    },
    [interactiveSpotlight, variant, onPointerMove],
  )

  return (
    <Tag
      onPointerMove={handlePointerMove}
      className={`${variant === 'deck' ? 'deck-chassis' : 'overflow-hidden rounded-[var(--radius-control)] border'} ${className}`.trim()}
      style={
        variant === 'recessed'
          ? {
              backgroundColor: 'var(--bg-inset)',
              borderColor: 'var(--wire)',
              ...style,
            }
          : style
      }
      {...rest}
    >
      {sunsetBar && <div className="sunset-bar relative z-10" aria-hidden="true" />}
      <div className="relative z-10">{children}</div>
    </Tag>
  )
}
