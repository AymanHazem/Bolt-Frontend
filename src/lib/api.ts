export interface ShortenRequest {
  originalUrl: string
  customAlias?: string
  expiresInDays?: number
}

export interface ShortenResponse {
  alias: string
  shortUrl: string
  qrCode?: string
  originalUrl: string
  expiresAt: string | null
  createdAt: string
  permanent: boolean
}

export type AliasAvailabilityReason = 'AVAILABLE' | 'TAKEN' | 'INVALID_FORMAT'

export interface AliasAvailabilityResponse {
  alias: string
  available: boolean
  reason: AliasAvailabilityReason
}

export interface PageMetadata {
  size: number
  number: number
  totalElements: number
  totalPages: number
}

export interface PagedUrlsResponse {
  content: ShortenResponse[]
  page: PageMetadata
}

export interface ApiErrorPayload {
  code: string
  message: string
  timestamp: string
}

export class BoltApiError extends Error {
  readonly status: number
  readonly code: string

  constructor(status: number, code: string, message: string) {
    super(message)
    this.name = 'BoltApiError'
    this.status = status
    this.code = code
  }
}

export const ALIAS_REGEX = /^[a-zA-Z0-9_-]{3,30}$/

const rawBaseUrl = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.trim()
export const API_BASE_URL = (rawBaseUrl && rawBaseUrl.length > 0 ? rawBaseUrl : 'http://localhost:8080').replace(
  /\/+$/,
  '',
)

async function parseErrorResponse(response: Response): Promise<BoltApiError> {
  try {
    const payload = (await response.json()) as Partial<ApiErrorPayload>
    if (payload && typeof payload.message === 'string') {
      return new BoltApiError(response.status, payload.code ?? 'API_ERROR', payload.message)
    }
  } catch {
    // Response was not JSON
  }
  return new BoltApiError(
    response.status,
    response.status === 401 ? 'UNAUTHORIZED' : `HTTP_${response.status}`,
    response.statusText || `Request failed with status ${response.status}`,
  )
}

export async function shortenUrl(
  payload: ShortenRequest,
  includeQr = true,
  idToken?: string | null,
): Promise<ShortenResponse> {
  const body: ShortenRequest = {
    originalUrl: payload.originalUrl.trim(),
  }
  if (payload.customAlias?.trim()) {
    body.customAlias = payload.customAlias.trim()
  }
  if (payload.expiresInDays !== undefined) {
    body.expiresInDays = payload.expiresInDays
  }

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  }
  if (idToken) {
    headers.Authorization = `Bearer ${idToken}`
  }

  const response = await fetch(`${API_BASE_URL}/urls?includeQr=${includeQr ? 'true' : 'false'}`, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
  })

  if (!response.ok) {
    throw await parseErrorResponse(response)
  }

  return (await response.json()) as ShortenResponse
}

export async function checkAliasAvailability(
  alias: string,
  signal?: AbortSignal,
): Promise<AliasAvailabilityResponse> {
  const cleaned = encodeURIComponent(alias.trim())
  const response = await fetch(`${API_BASE_URL}/urls/availability?alias=${cleaned}`, {
    headers: { Accept: 'application/json' },
    cache: 'no-store',
    signal,
  })

  if (!response.ok) {
    throw await parseErrorResponse(response)
  }

  return (await response.json()) as AliasAvailabilityResponse
}

export async function getMyUrls(
  idToken: string,
  params: { q?: string; page?: number; size?: number } = {},
  signal?: AbortSignal,
): Promise<PagedUrlsResponse> {
  const searchParams = new URLSearchParams()
  const trimmedQuery = params.q?.trim()
  if (trimmedQuery) {
    searchParams.set('q', trimmedQuery)
  }
  searchParams.set('page', String(params.page ?? 0))
  searchParams.set('size', String(params.size ?? 10))

  const response = await fetch(`${API_BASE_URL}/urls/me?${searchParams.toString()}`, {
    headers: {
      Accept: 'application/json',
      Authorization: `Bearer ${idToken}`,
    },
    signal,
  })

  if (!response.ok) {
    throw await parseErrorResponse(response)
  }

  return (await response.json()) as PagedUrlsResponse
}

export async function getUrlInfo(alias: string, includeQr = false): Promise<ShortenResponse> {
  const cleaned = encodeURIComponent(alias.trim())
  const response = await fetch(
    `${API_BASE_URL}/urls/${cleaned}?includeQr=${includeQr ? 'true' : 'false'}`,
    {
      headers: { Accept: 'application/json' },
    },
  )

  if (!response.ok) {
    throw await parseErrorResponse(response)
  }

  return (await response.json()) as ShortenResponse
}

export async function deleteUrl(alias: string, idToken: string): Promise<void> {
  const cleaned = encodeURIComponent(alias.trim())
  const response = await fetch(`${API_BASE_URL}/urls/${cleaned}`, {
    method: 'DELETE',
    headers: {
      Authorization: `Bearer ${idToken}`,
    },
  })

  if (!response.ok) {
    throw await parseErrorResponse(response)
  }
}

export function getQrEndpointUrl(alias: string): string {
  return `${API_BASE_URL}/urls/${encodeURIComponent(alias.trim())}/qr`
}

export async function downloadQrPng(alias: string): Promise<void> {
  const url = getQrEndpointUrl(alias)
  const response = await fetch(url, { headers: { Accept: 'image/png' } })
  if (!response.ok) {
    throw await parseErrorResponse(response)
  }

  const blob = await response.blob()
  const objectUrl = URL.createObjectURL(blob)
  try {
    const anchor = document.createElement('a')
    anchor.href = objectUrl
    anchor.download = `bolt-${alias.trim()}.png`
    document.body.appendChild(anchor)
    anchor.click()
    anchor.remove()
  } finally {
    URL.revokeObjectURL(objectUrl)
  }
}

/** Extracts a bare alias whether the user pastes "abc123" or "https://host/abc123" */
export function extractAliasInput(raw: string): string {
  const trimmed = raw.trim()
  if (!trimmed) return ''
  try {
    const parsed = new URL(trimmed)
    const segments = parsed.pathname.split('/').filter(Boolean)
    return segments.at(-1) ?? ''
  } catch {
    return trimmed.replace(/^\/+|\/+$/g, '')
  }
}
