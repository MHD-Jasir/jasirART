import { isApiConfigured } from '../../../config/env'
import { apiRequest } from '../../../lib/api-client'
import { isDevPreviewSessionActive } from '../auth/dev-preview'
import { loadDevStore, makeDevId, updateDevStore } from '../dev-store'
import type { AdminAnnouncement, AnnouncementPayload } from './types'

export const adminAnnouncementKeys = {
  all: ['admin', 'announcements'] as const,
}

export async function fetchAdminAnnouncements(): Promise<AdminAnnouncement[]> {
  if (!isApiConfigured && isDevPreviewSessionActive()) {
    return loadDevStore().announcements
  }
  return apiRequest<AdminAnnouncement[]>('/admin/announcements')
}

export async function createAnnouncementDraft(
  payload: AnnouncementPayload,
): Promise<AdminAnnouncement> {
  if (!isApiConfigured && isDevPreviewSessionActive()) {
    const store = loadDevStore()
    const ev = payload.relatedEventId
      ? store.events.find((e) => e.eventId === payload.relatedEventId)
      : undefined
    const created: AdminAnnouncement = {
      announcementId: makeDevId('ann'),
      title: payload.title,
      body: payload.body,
      type: payload.type,
      priority: payload.priority,
      status: 'Draft',
      relatedEventId: payload.relatedEventId,
      relatedEventName: ev?.name,
      expiresAt: payload.expiresAt,
      updatedAt: new Date().toISOString(),
    }
    updateDevStore((prev) => ({
      ...prev,
      announcements: [created, ...prev.announcements],
    }))
    return created
  }
  return apiRequest<AdminAnnouncement>('/admin/announcements', {
    method: 'POST',
    body: payload,
  })
}

export async function updateAnnouncementDraft(
  announcementId: string,
  payload: AnnouncementPayload,
): Promise<AdminAnnouncement> {
  if (!isApiConfigured && isDevPreviewSessionActive()) {
    let updated: AdminAnnouncement | undefined
    updateDevStore((prev) => ({
      ...prev,
      announcements: prev.announcements.map((a) => {
        if (a.announcementId !== announcementId) return a
        updated = {
          ...a,
          ...payload,
          updatedAt: new Date().toISOString(),
        }
        return updated
      }),
    }))
    if (!updated) throw new Error('Announcement not found.')
    return updated
  }
  return apiRequest<AdminAnnouncement>(
    `/admin/announcements/${encodeURIComponent(announcementId)}`,
    {
      method: 'PATCH',
      body: payload,
    },
  )
}

export async function publishAnnouncement(
  announcementId: string,
): Promise<AdminAnnouncement> {
  if (!isApiConfigured && isDevPreviewSessionActive()) {
    let updated: AdminAnnouncement | undefined
    const now = new Date().toISOString()
    updateDevStore((prev) => ({
      ...prev,
      announcements: prev.announcements.map((a) => {
        if (a.announcementId !== announcementId) return a
        updated = {
          ...a,
          status: 'Published',
          publishedAt: now,
          updatedAt: now,
        }
        return updated
      }),
    }))
    if (!updated) throw new Error('Announcement not found.')
    return updated
  }
  return apiRequest<AdminAnnouncement>(
    `/admin/announcements/${encodeURIComponent(announcementId)}/publish`,
    { method: 'POST' },
  )
}

export async function archiveAnnouncement(
  announcementId: string,
): Promise<AdminAnnouncement> {
  if (!isApiConfigured && isDevPreviewSessionActive()) {
    let updated: AdminAnnouncement | undefined
    updateDevStore((prev) => ({
      ...prev,
      announcements: prev.announcements.map((a) => {
        if (a.announcementId !== announcementId) return a
        updated = {
          ...a,
          status: 'Archived',
          updatedAt: new Date().toISOString(),
        }
        return updated
      }),
    }))
    if (!updated) throw new Error('Announcement not found.')
    return updated
  }
  return apiRequest<AdminAnnouncement>(
    `/admin/announcements/${encodeURIComponent(announcementId)}/archive`,
    { method: 'POST' },
  )
}
