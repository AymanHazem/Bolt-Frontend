export function formatShortDate(iso: string | null): string {
  if (!iso) return 'Never'
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return 'Unknown'
  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

export function formatRedirectSummary(permanent: boolean, expiresAt: string | null): string {
  if (permanent || !expiresAt) {
    return '301 Permanent'
  }
  return `302 Exp ${formatShortDate(expiresAt)}`
}

export function extractHost(url: string): string {
  try {
    return new URL(url).host
  } catch {
    return url
  }
}

export function stripProtocol(url: string): string {
  return url.replace(/^https?:\/\//i, '')
}

export function computeCompression(originalUrl: string, shortUrl: string): number | null {
  if (!originalUrl || !shortUrl || originalUrl.length <= shortUrl.length) {
    return null
  }
  return Math.round(((originalUrl.length - shortUrl.length) / originalUrl.length) * 100)
}
