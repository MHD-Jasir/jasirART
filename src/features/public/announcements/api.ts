import { apiRequest } from '../../../lib/api-client'
import type { AnnouncementType, PublicAnnouncement } from './types'

export const announcementKeys = {
  all: ['announcements'] as const,
  detail: (announcementId: string) => ['announcement', announcementId] as const,
}

interface BackendAnnouncement {
  id: string
  title: string
  body: string
  type: string
  relatedEventId: string | null
  relatedEventName?: string | null
  priority: number
  status: 'draft' | 'published' | 'archived'
  publishedAt: string | null
  expiresAt: string | null
  createdAt: string
  updatedAt: string
}

function mapAnnouncementType(type: string): AnnouncementType {
  if (type === 'delay' || type === 'rescheduled' || type === 'schedule') {
    return 'schedule'
  }
  if (type === 'results' || type === 'result') return 'result'
  if (type === 'important' || type === 'urgent') return 'urgent'
  return 'general'
}

function mapAnnouncement(item: BackendAnnouncement): PublicAnnouncement {
  const summary =
    item.body.length > 160 ? `${item.body.slice(0, 157).trim()}...` : item.body
  return {
    announcementId: item.id,
    title: item.title,
    type: mapAnnouncementType(item.type),
    priority: item.priority >= 50 ? 'high' : 'normal',
    publishedAt: item.publishedAt ?? item.createdAt,
    summary,
    body: item.body,
    relatedEventId: item.relatedEventId ?? undefined,
    relatedEventName: item.relatedEventName ?? undefined,
  }
}

export async function fetchAnnouncements(): Promise<PublicAnnouncement[]> {
  const res = await apiRequest<{ items: BackendAnnouncement[] }>('/announcements')
  return (res.items ?? []).map(mapAnnouncement)
}

export async function fetchAnnouncementDetail(
  announcementId: string,
): Promise<PublicAnnouncement> {
  const item = await apiRequest<BackendAnnouncement>(
    `/announcements/${encodeURIComponent(announcementId)}`,
  )
  return mapAnnouncement(item)
}
