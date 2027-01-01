import { apiRequest } from '../../../lib/api-client'
import type { AnnouncementType } from '../../public/announcements/types'
import type {
  AdminAnnouncement,
  AdminAnnouncementStatus,
  AnnouncementPayload,
} from './types'

export const adminAnnouncementKeys = {
  all: ['admin', 'announcements'] as const,
}

type BackendAnnouncementType =
  | 'general'
  | 'delay'
  | 'rescheduled'
  | 'results'
  | 'important'
  | 'notice'

interface BackendAnnouncement {
  id: string
  title: string
  body: string
  type: BackendAnnouncementType
  relatedEventId: string | null
  relatedEventName?: string | null
  priority: number
  status: 'draft' | 'published' | 'archived'
  publishedAt: string | null
  expiresAt: string | null
  updatedAt: string
}

const TO_BACKEND_TYPE: Record<AnnouncementType, BackendAnnouncementType> = {
  general: 'general',
  schedule: 'rescheduled',
  result: 'results',
  urgent: 'important',
}

function fromBackendType(t: BackendAnnouncementType): AnnouncementType {
  if (t === 'delay' || t === 'rescheduled') return 'schedule'
  if (t === 'results') return 'result'
  if (t === 'important') return 'urgent'
  return 'general'
}

function fromBackendStatus(
  s: BackendAnnouncement['status'],
): AdminAnnouncementStatus {
  if (s === 'published') return 'Published'
  if (s === 'archived') return 'Archived'
  return 'Draft'
}

function mapAnnouncement(a: BackendAnnouncement): AdminAnnouncement {
  return {
    announcementId: a.id,
    title: a.title,
    body: a.body,
    type: fromBackendType(a.type),
    priority: a.priority >= 50 ? 'high' : 'normal',
    status: fromBackendStatus(a.status),
    relatedEventId: a.relatedEventId ?? undefined,
    relatedEventName: a.relatedEventName ?? undefined,
    publishedAt: a.publishedAt ?? undefined,
    expiresAt: a.expiresAt ?? undefined,
    updatedAt: a.updatedAt,
  }
}

export async function fetchAdminAnnouncements(): Promise<AdminAnnouncement[]> {
  const res = await apiRequest<{ items: BackendAnnouncement[] }>(
    '/admin/announcements',
  )
  return (res.items ?? []).map(mapAnnouncement)
}

export async function createAnnouncementDraft(
  payload: AnnouncementPayload,
): Promise<AdminAnnouncement> {
  const res = await apiRequest<BackendAnnouncement>('/admin/announcements', {
    method: 'POST',
    body: {
      title: payload.title,
      body: payload.body,
      type: TO_BACKEND_TYPE[payload.type],
      relatedEventId: payload.relatedEventId || null,
      priority: payload.priority === 'high' ? 80 : 10,
      expiresAt: payload.expiresAt || null,
    },
  })
  return mapAnnouncement(res)
}

export async function updateAnnouncementDraft(
  announcementId: string,
  payload: AnnouncementPayload,
): Promise<AdminAnnouncement> {
  const res = await apiRequest<BackendAnnouncement>(
    `/admin/announcements/${encodeURIComponent(announcementId)}`,
    {
      method: 'PATCH',
      body: {
        title: payload.title,
        body: payload.body,
        type: TO_BACKEND_TYPE[payload.type],
        relatedEventId: payload.relatedEventId || null,
        priority: payload.priority === 'high' ? 80 : 10,
        expiresAt: payload.expiresAt || null,
      },
    },
  )
  return mapAnnouncement(res)
}

export async function publishAnnouncement(
  announcementId: string,
): Promise<AdminAnnouncement> {
  const res = await apiRequest<BackendAnnouncement>(
    `/admin/announcements/${encodeURIComponent(announcementId)}/publish`,
    { method: 'POST' },
  )
  return mapAnnouncement(res)
}

export async function archiveAnnouncement(
  announcementId: string,
): Promise<AdminAnnouncement> {
  const res = await apiRequest<BackendAnnouncement>(
    `/admin/announcements/${encodeURIComponent(announcementId)}/archive`,
    { method: 'POST' },
  )
  return mapAnnouncement(res)
}
