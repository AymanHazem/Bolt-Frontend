import type { ShortenResponse } from './api'

export type StoredLink = Omit<ShortenResponse, 'qrCode'>

const STORAGE_KEY = 'bolt:recent-links:v1'
const MAX_STORED_LINKS = 50

export function loadRecentLinks(): StoredLink[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as unknown
    if (!Array.isArray(parsed)) return []
    return parsed.filter(
      (item): item is StoredLink =>
        Boolean(item) &&
        typeof item === 'object' &&
        typeof (item as StoredLink).alias === 'string' &&
        typeof (item as StoredLink).shortUrl === 'string' &&
        typeof (item as StoredLink).originalUrl === 'string',
    )
  } catch {
    return []
  }
}

export function saveRecentLink(link: ShortenResponse): StoredLink[] {
  const entry: StoredLink = {
    alias: link.alias,
    shortUrl: link.shortUrl,
    originalUrl: link.originalUrl,
    expiresAt: link.expiresAt,
    createdAt: link.createdAt,
    permanent: link.permanent,
  }

  const existing = loadRecentLinks().filter((item) => item.alias !== entry.alias)
  const next = [entry, ...existing].slice(0, MAX_STORED_LINKS)
  persistLinks(next)
  return next
}

export function removeRecentLink(alias: string): StoredLink[] {
  const next = loadRecentLinks().filter((item) => item.alias !== alias)
  persistLinks(next)
  return next
}

export function clearRecentLinks(): StoredLink[] {
  try {
    localStorage.removeItem(STORAGE_KEY)
  } catch {
    // Ignore storage quota / privacy mode errors
  }
  return []
}

function persistLinks(links: StoredLink[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(links))
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}
