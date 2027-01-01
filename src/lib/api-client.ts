import { env, isApiConfigured } from '../config/env'
import { getSupabaseClient } from './supabase'

export type ApiErrorKind =
  | 'not_configured'
  | 'unauthorized'
  | 'forbidden'
  | 'validation'
  | 'conflict'
  | 'server'
  | 'network'
  | 'http'
  | 'parse'
  | 'unknown'

export class ApiError extends Error {
  readonly kind: ApiErrorKind
  readonly status?: number
  readonly code?: string
  readonly requestId?: string
  readonly fieldErrors?: Record<string, string>

  constructor(
    message: string,
    kind: ApiErrorKind,
    options?: {
      status?: number
      code?: string
      requestId?: string
      fieldErrors?: Record<string, string>
    },
  ) {
    super(message)
    this.name = 'ApiError'
    this.kind = kind
    this.status = options?.status
    this.code = options?.code
    this.requestId = options?.requestId
    this.fieldErrors = options?.fieldErrors
  }
}

export function normalizeApiError(error: unknown): ApiError {
  if (error instanceof ApiError) return error
  if (error instanceof TypeError) {
    return new ApiError(
      'Unable to reach the festival server. Please check your connection and try again.',
      'network',
    )
  }
  if (error instanceof Error) {
    return new ApiError(error.message, 'unknown')
  }
  return new ApiError('An unexpected error occurred.', 'unknown')
}

export interface RequestOptions extends Omit<RequestInit, 'body'> {
  params?: Record<string, string | number | boolean | undefined | null>
  body?: unknown
}

function buildUrl(
  path: string,
  params?: Record<string, string | number | boolean | undefined | null>,
): string {
  const base = env.VITE_API_BASE_URL.replace(/\/+$/, '')
  const normalizedPath = path.startsWith('/') ? path : `/${path}`
  const url = new URL(`${base}${normalizedPath}`, window.location.origin)

  if (params) {
    for (const [key, val] of Object.entries(params)) {
      if (val !== undefined && val !== null && val !== '') {
        url.searchParams.set(key, String(val))
      }
    }
  }

  return base ? url.toString() : `${normalizedPath}${url.search}`
}

const PREVIEW_TOKEN_KEY = 'gulrang_preview_token'

export function getPreviewToken(): string | null {
  try {
    return window.sessionStorage.getItem(PREVIEW_TOKEN_KEY)
  } catch {
    return null
  }
}

export function setPreviewToken(token: string | null): void {
  try {
    if (token) {
      window.sessionStorage.setItem(PREVIEW_TOKEN_KEY, token)
    } else {
      window.sessionStorage.removeItem(PREVIEW_TOKEN_KEY)
    }
  } catch {
    // Ignore storage errors
  }
}

async function getAuthHeader(): Promise<Record<string, string>> {
  const supabase = getSupabaseClient()
  if (supabase) {
    const { data } = await supabase.auth.getSession()
    const token = data.session?.access_token
    if (token) return { Authorization: `Bearer ${token}` }
  }
  const previewToken = getPreviewToken()
  return previewToken ? { Authorization: `Bearer ${previewToken}` } : {}
}

function classifyHttpError(status: number): ApiErrorKind {
  if (status === 401) return 'unauthorized'
  if (status === 403) return 'forbidden'
  if (status === 409) return 'conflict'
  if (status === 400 || status === 422) return 'validation'
  if (status >= 500) return 'server'
  return 'http'
}

export async function apiRequest<T>(
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  if (!isApiConfigured) {
    throw new ApiError(
      'Backend API base URL (VITE_API_BASE_URL) is not configured yet. Connect the backend endpoint to load live festival data.',
      'not_configured',
    )
  }

  const { params, body, headers, ...init } = options
  const url = buildUrl(path, params)
  const isFormData = typeof FormData !== 'undefined' && body instanceof FormData
  const authHeader = await getAuthHeader()

  let response: Response
  try {
    response = await fetch(url, {
      ...init,
      headers: {
        Accept: 'application/json',
        ...authHeader,
        ...(body !== undefined && !isFormData
          ? { 'Content-Type': 'application/json' }
          : {}),
        ...headers,
      },
      body:
        body === undefined
          ? undefined
          : isFormData
            ? body
            : JSON.stringify(body),
    })
  } catch (err) {
    throw normalizeApiError(err)
  }

  if (!response.ok) {
    let message = `Request failed with status ${response.status}`
    let code: string | undefined
    let requestId = response.headers.get('x-request-id') ?? undefined
    let fieldErrors: Record<string, string> | undefined

    try {
      const payload = (await response.json()) as {
        message?: string
        error?:
          | string
          | {
              code?: string
              message?: string
              requestId?: string
              details?: Array<{ field: string; message: string }>
            }
        code?: string
        requestId?: string
        fieldErrors?: Record<string, string>
      }
      if (payload.error && typeof payload.error === 'object') {
        if (payload.error.message) message = payload.error.message
        if (payload.error.code) code = payload.error.code
        if (payload.error.requestId) requestId = payload.error.requestId
        if (Array.isArray(payload.error.details)) {
          fieldErrors = {}
          for (const detail of payload.error.details) {
            if (detail.field) {
              fieldErrors[detail.field] = detail.message
            }
          }
        }
      } else {
        if (payload.message) message = payload.message
        else if (typeof payload.error === 'string') message = payload.error
        code = payload.code
        if (payload.requestId) requestId = payload.requestId
        if (payload.fieldErrors) fieldErrors = payload.fieldErrors
      }
    } catch {
      // Keep default status message when error body is not JSON
    }

    const kind = classifyHttpError(response.status)
    if (kind === 'unauthorized') {
      message = 'Your session has expired or is invalid. Please sign in again.'
    } else if (kind === 'forbidden') {
      message =
        message || 'You do not have permission to perform this action.'
    }

    throw new ApiError(message, kind, {
      status: response.status,
      code,
      requestId,
      fieldErrors,
    })
  }

  if (response.status === 204) {
    return undefined as T
  }

  try {
    return (await response.json()) as T
  } catch {
    throw new ApiError('Received an invalid response from the server.', 'parse')
  }
}

export async function apiDownloadBlob(
  path: string,
  params?: Record<string, string | number | boolean | undefined | null>,
): Promise<Blob> {
  if (!isApiConfigured) {
    throw new ApiError(
      'Backend API base URL (VITE_API_BASE_URL) is not configured yet.',
      'not_configured',
    )
  }

  const url = buildUrl(path, params)
  const authHeader = await getAuthHeader()
  const response = await fetch(url, {
    headers: {
      Accept: 'text/csv, application/octet-stream, */*',
      ...authHeader,
    },
  })

  if (!response.ok) {
    throw new ApiError(
      `Download failed with status ${response.status}`,
      classifyHttpError(response.status),
      { status: response.status },
    )
  }

  return response.blob()
}
