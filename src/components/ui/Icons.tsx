import type { SVGProps } from 'react'

type IconProps = SVGProps<SVGSVGElement> & {
  size?: number
}

const baseProps = (size: number): SVGProps<SVGSVGElement> => ({
  width: size,
  height: size,
  viewBox: '0 0 20 20',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.75,
  strokeLinecap: 'square',
  strokeLinejoin: 'miter',
  'aria-hidden': true,
})

export function CopyIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...baseProps(size)} {...props}>
      <rect x="7" y="7" width="10" height="10" />
      <path d="M13 7V3H3v10h4" />
    </svg>
  )
}

export function CheckIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...baseProps(size)} {...props}>
      <path d="M3.5 10.5L8 15l8.5-9.5" />
    </svg>
  )
}

export function QrIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...baseProps(size)} {...props}>
      <rect x="3" y="3" width="5.5" height="5.5" />
      <rect x="11.5" y="3" width="5.5" height="5.5" />
      <rect x="3" y="11.5" width="5.5" height="5.5" />
      <path d="M11.5 11.5h2v2h-2zM15 11.5h2v5.5h-5.5v-2" />
    </svg>
  )
}

export function ExternalIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...baseProps(size)} {...props}>
      <path d="M11 3h6v6" />
      <path d="M17 3L9.5 10.5" />
      <path d="M14 11.5V17H3V6h5.5" />
    </svg>
  )
}

export function DownloadIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...baseProps(size)} {...props}>
      <path d="M10 3v9.5" />
      <path d="M6 9l4 4 4-4" />
      <path d="M3 16.5h14" />
    </svg>
  )
}

export function RefreshIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...baseProps(size)} {...props}>
      <path d="M16.5 10a6.5 6.5 0 1 1-1.9-4.6" />
      <path d="M16.5 3.5v3.5H13" />
    </svg>
  )
}

export function TrashIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...baseProps(size)} {...props}>
      <path d="M3.5 5.5h13" />
      <path d="M7.5 5.5V3.5h5v2" />
      <path d="M5.5 5.5l.75 11h7.5l.75-11" />
      <path d="M8.5 8.5v5M11.5 8.5v5" />
    </svg>
  )
}

export function SearchIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...baseProps(size)} {...props}>
      <circle cx="9" cy="9" r="5.5" />
      <path d="M13.2 13.2L17 17" />
    </svg>
  )
}

export function CloseIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...baseProps(size)} {...props}>
      <path d="M4.5 4.5l11 11M15.5 4.5l-11 11" />
    </svg>
  )
}

export function AlertIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...baseProps(size)} {...props}>
      <path d="M10 3L17.5 16.5H2.5L10 3z" />
      <path d="M10 8v4" />
      <path d="M10 14.25h.01" />
    </svg>
  )
}

export function SunIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...baseProps(size)} {...props}>
      <circle cx="10" cy="10" r="3.5" />
      <path d="M10 2.5v2M10 15.5v2M2.5 10h2M15.5 10h2M4.7 4.7l1.4 1.4M13.9 13.9l1.4 1.4M15.3 4.7l-1.4 1.4M6.1 13.9l-1.4 1.4" />
    </svg>
  )
}

export function MoonIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...baseProps(size)} {...props}>
      <path d="M15.8 12.2A6.5 6.5 0 0 1 7.8 4.2a6.5 6.5 0 1 0 8 8z" />
    </svg>
  )
}

export function PauseIcon({ size = 15, ...props }: IconProps) {
  return (
    <svg {...baseProps(size)} {...props}>
      <rect x="5" y="4" width="3.2" height="12" fill="currentColor" stroke="none" />
      <rect x="11.8" y="4" width="3.2" height="12" fill="currentColor" stroke="none" />
    </svg>
  )
}

export function PlayIcon({ size = 15, ...props }: IconProps) {
  return (
    <svg {...baseProps(size)} {...props}>
      <path d="M6 4.2l9.5 5.8L6 15.8V4.2z" fill="currentColor" stroke="none" />
    </svg>
  )
}

export function LinkIcon({ size = 16, ...props }: IconProps) {
  return (
    <svg {...baseProps(size)} {...props}>
      <path d="M8.5 11.5l3-3" />
      <path d="M10.5 6.5l1.5-1.5a3.2 3.2 0 1 1 4.5 4.5L15 11" />
      <path d="M9.5 13.5L8 15a3.2 3.2 0 1 1-4.5-4.5L5 9" />
    </svg>
  )
}

export function LogOutIcon({ size = 15, ...props }: IconProps) {
  return (
    <svg {...baseProps(size)} {...props}>
      <path d="M8 3.5H4v13h4" />
      <path d="M13 6.5L16.5 10 13 13.5" />
      <path d="M7.5 10h9" />
    </svg>
  )
}

export function LockIcon({ size = 15, ...props }: IconProps) {
  return (
    <svg {...baseProps(size)} {...props}>
      <rect x="4.5" y="9" width="11" height="8" />
      <path d="M7 9V6.5a3 3 0 0 1 6 0V9" />
    </svg>
  )
}

export function ChevronLeftIcon({ size = 15, ...props }: IconProps) {
  return (
    <svg {...baseProps(size)} {...props}>
      <path d="M12.5 4.5L7 10l5.5 5.5" />
    </svg>
  )
}

export function ChevronRightIcon({ size = 15, ...props }: IconProps) {
  return (
    <svg {...baseProps(size)} {...props}>
      <path d="M7.5 4.5L13 10l-5.5 5.5" />
    </svg>
  )
}

export function SpinnerIcon({ size = 16, className = '', ...props }: IconProps) {
  return (
    <svg {...baseProps(size)} className={`bolt-spin ${className}`.trim()} {...props}>
      <circle cx="10" cy="10" r="6.5" strokeOpacity="0.25" />
      <path d="M10 3.5a6.5 6.5 0 0 1 6.5 6.5" />
    </svg>
  )
}

export function SegmentedSun({ size = 28, idPrefix = 'nav' }: { size?: number; idPrefix?: string }) {
  const gradId = `${idPrefix}-sun-grad`
  const maskId = `${idPrefix}-sun-slices`
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 80 80"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <defs>
        <linearGradient id={gradId} x1="40" y1="6" x2="40" y2="74" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFE07D" />
          <stop offset="52%" stopColor="#FFB830" />
          <stop offset="100%" stopColor="#FF3B7F" />
        </linearGradient>
        <mask id={maskId}>
          <rect width="80" height="80" fill="white" />
          <rect x="0" y="43" width="80" height="3.5" fill="black" />
          <rect x="0" y="51" width="80" height="4.5" fill="black" />
          <rect x="0" y="60" width="80" height="5.5" fill="black" />
          <rect x="0" y="70" width="80" height="6.5" fill="black" />
        </mask>
      </defs>
      <circle cx="40" cy="40" r="34" fill={`url(#${gradId})`} mask={`url(#${maskId})`} />
    </svg>
  )
}
