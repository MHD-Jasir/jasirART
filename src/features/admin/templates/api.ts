import { apiRequest } from '../../../lib/api-client'
import type {
  PosterTemplateLayout,
  PosterTextFieldConfig,
  RegisterTemplatePayload,
  ResultTemplate,
  SignedTemplateUploadResponse,
} from './types'

export const adminTemplateKeys = {
  all: ['admin', 'templates'] as const,
  activePublic: ['public', 'activeTemplate'] as const,
}

interface BackendPosterFieldConfig {
  x: number
  y: number
  maxWidth: number
  fontFamily: string
  fontSize: number
  fontWeight?: string
  lineHeight?: number
  color: string
  align: 'left' | 'center' | 'right'
}

interface BackendPosterLayoutConfig {
  canvas: { width: number; height: number }
  fields: {
    festivalTitle: BackendPosterFieldConfig
    eventTitle: BackendPosterFieldConfig
    eventMeta: BackendPosterFieldConfig
    winnerNames: BackendPosterFieldConfig
    footerDate: BackendPosterFieldConfig
  }
}

interface BackendResultTemplate {
  id: string
  name: string
  assetUrl: string
  mimeType: 'image/png' | 'image/jpeg' | 'image/webp'
  imageWidth: number
  imageHeight: number
  layoutConfig: BackendPosterLayoutConfig
  isActive: boolean
  updatedAt: string
}

function toFrontendField(
  key: PosterTextFieldConfig['key'],
  label: string,
  f: BackendPosterFieldConfig,
): PosterTextFieldConfig {
  return {
    key,
    label,
    enabled: true,
    x: f.x,
    y: f.y,
    maxWidth: f.maxWidth,
    fontFamily: f.fontFamily,
    fontSize: f.fontSize,
    fontWeight: (f.fontWeight === '400' || f.fontWeight === '600' || f.fontWeight === '700'
      ? f.fontWeight
      : '700'),
    align: f.align,
    lineHeight: f.lineHeight ?? 1.3,
    color: f.color,
  }
}

function toBackendLayout(
  layout: PosterTemplateLayout,
  width: number,
  height: number,
): BackendPosterLayoutConfig {
  const byKey = new Map(layout.fields.map((f) => [f.key, f]))
  const pick = (
    key: PosterTextFieldConfig['key'],
    fallbackY: number,
  ): BackendPosterFieldConfig => {
    const f = byKey.get(key)
    return {
      x: f?.x ?? Math.round(width / 2),
      y: f?.y ?? fallbackY,
      maxWidth: f?.maxWidth ?? Math.round(width * 0.8),
      fontFamily: f?.fontFamily ?? 'Georgia, serif',
      fontSize: f?.fontSize ?? 42,
      fontWeight: f?.fontWeight ?? '700',
      lineHeight: f?.lineHeight ?? 1.3,
      color: f?.color ?? '#1c1917',
      align: f?.align ?? 'center',
    }
  }

  return {
    canvas: { width, height },
    fields: {
      festivalTitle: pick('eventTitle', 160),
      eventTitle: pick('eventTitle', 260),
      eventMeta: pick('positionLabels', 340),
      winnerNames: pick('winnerNames', 520),
      footerDate: pick('festivalDate', height - 120),
    },
  }
}

function mapTemplate(t: BackendResultTemplate): ResultTemplate {
  const f = t.layoutConfig?.fields
  const fields: PosterTextFieldConfig[] = f
    ? [
        toFrontendField('eventTitle', 'Event Title', f.eventTitle),
        toFrontendField('positionLabels', 'Position Labels', f.eventMeta),
        toFrontendField('winnerNames', 'Winner Names', f.winnerNames),
        toFrontendField('festivalDate', 'Footer Date', f.footerDate),
      ]
    : []
  return {
    templateId: t.id,
    name: t.name,
    imageUrl: t.assetUrl,
    width: t.imageWidth,
    height: t.imageHeight,
    active: t.isActive,
    layout: { fields },
    updatedAt: t.updatedAt,
  }
}

export async function fetchAdminTemplates(): Promise<ResultTemplate[]> {
  const res = await apiRequest<{ items: BackendResultTemplate[] }>(
    '/admin/result-templates',
  )
  return (res.items ?? []).map(mapTemplate)
}

export async function requestTemplateUploadUrl(
  fileName: string,
  contentType: string,
): Promise<SignedTemplateUploadResponse> {
  return apiRequest<SignedTemplateUploadResponse>(
    '/admin/result-templates/upload-url',
    {
      method: 'POST',
      body: { fileName, mimeType: contentType },
    },
  )
}

export async function uploadFileToSignedUrl(
  uploadUrl: string,
  file: File,
): Promise<void> {
  const response = await fetch(uploadUrl, {
    method: 'PUT',
    headers: { 'Content-Type': file.type },
    body: file,
  })
  if (!response.ok) {
    throw new Error(`Template upload failed with status ${response.status}`)
  }
}

export async function registerTemplateAsset(
  payload: RegisterTemplatePayload,
): Promise<ResultTemplate> {
  const res = await apiRequest<BackendResultTemplate>(
    '/admin/result-templates',
    {
      method: 'POST',
      body: {
        name: payload.name,
        storagePath: payload.storagePath,
        mimeType: 'image/png',
        imageWidth: payload.width,
        imageHeight: payload.height,
        layoutConfig: toBackendLayout(
          payload.layout,
          payload.width,
          payload.height,
        ),
      },
    },
  )
  return mapTemplate(res)
}

export async function updateTemplateLayout(
  templateId: string,
  layout: PosterTemplateLayout,
): Promise<ResultTemplate> {
  const res = await apiRequest<BackendResultTemplate>(
    `/admin/result-templates/${encodeURIComponent(templateId)}`,
    {
      method: 'PATCH',
      body: {
        layoutConfig: toBackendLayout(layout, 1500, 2000),
      },
    },
  )
  return mapTemplate(res)
}

export async function activateTemplate(
  templateId: string,
): Promise<ResultTemplate> {
  const res = await apiRequest<BackendResultTemplate>(
    `/admin/result-templates/${encodeURIComponent(templateId)}/activate`,
    { method: 'POST' },
  )
  return mapTemplate(res)
}
