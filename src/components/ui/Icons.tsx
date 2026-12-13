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

export function GitHubIcon({ size = 15, ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      {...props}
    >
      <path d="M12 2C6.48 2 2 6.58 2 12.26c0 4.53 2.87 8.37 6.84 9.73.5.09.68-.22.68-.49 0-.24-.01-.88-.01-1.73-2.78.62-3.37-1.37-3.37-1.37-.45-1.18-1.11-1.5-1.11-1.5-.91-.64.07-.63.07-.63 1 .07 1.53 1.05 1.53 1.05.9 1.57 2.36 1.12 2.94.86.09-.67.35-1.12.64-1.38-2.22-.26-4.56-1.14-4.56-5.08 0-1.12.39-2.04 1.03-2.76-.1-.26-.45-1.3.1-2.71 0 0 .84-.28 2.75 1.05A9.38 9.38 0 0 1 12 6.84c.85 0 1.7.12 2.5.35 1.91-1.33 2.75-1.05 2.75-1.05.55 1.41.2 2.45.1 2.71.64.72 1.03 1.64 1.03 2.76 0 3.95-2.34 4.82-4.57 5.07.36.32.68.94.68 1.9 0 1.37-.01 2.48-.01 2.82 0 .27.18.59.69.49A10.26 10.26 0 0 0 22 12.26C22 6.58 17.52 2 12 2z" />
    </svg>
  )
}

export function LinkedInIcon({ size = 15, ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      {...props}
    >
      <path d="M19 3A2 2 0 0 1 21 5v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z" />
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
          <stop offset="0%" stopColor="#FFF2A6" />
          <stop offset="55%" stopColor="#FFD03B" />
          <stop offset="100%" stopColor="#FF881F" />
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
