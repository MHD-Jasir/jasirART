import { apiRequest } from '../../../lib/api-client'
import type { ScheduleItemStatus } from '../../public/schedule/types'
import type { AdminScheduleItem, ScheduleItemPayload } from './types'

export const adminScheduleKeys = {
  all: ['admin', 'schedule'] as const,
}

type BackendScheduleStatus =
  | 'scheduled'
  | 'ongoing'
  | 'delayed'
  | 'completed'
  | 'cancelled'

interface BackendScheduleItem {
  id: string
  eventId: string | null
  eventName?: string | null
  title: string
  eventDate: string
  startTime: string | null
  endTime: string | null
  venue: string | null
  status: BackendScheduleStatus
  adminNote?: string | null
  updatedAt: string
}

const TO_BACKEND_STATUS: Record<ScheduleItemStatus, BackendScheduleStatus> = {
  Upcoming: 'scheduled',
  Ongoing: 'ongoing',
  Delayed: 'delayed',
  Completed: 'completed',
}

const FROM_BACKEND_STATUS: Record<BackendScheduleStatus, ScheduleItemStatus> = {
  scheduled: 'Upcoming',
  ongoing: 'Ongoing',
  delayed: 'Delayed',
  completed: 'Completed',
  cancelled: 'Delayed',
}

function mapSchedule(item: BackendScheduleItem): AdminScheduleItem {
  return {
    scheduleId: item.id,
    eventId: item.eventId ?? undefined,
    eventName: item.eventName ?? undefined,
    title: item.title,
    date: item.eventDate,
    startTime: item.startTime ?? '',
    endTime: item.endTime ?? '',
    venue: item.venue ?? '',
    status: FROM_BACKEND_STATUS[item.status] ?? 'Upcoming',
    adminNote: item.adminNote ?? undefined,
    updatedAt: item.updatedAt,
  }
}

export async function fetchAdminSchedule(): Promise<AdminScheduleItem[]> {
  const res = await apiRequest<{ items: BackendScheduleItem[] }>(
    '/admin/schedule',
  )
  return (res.items ?? []).map(mapSchedule)
}

export async function createAdminScheduleItem(
  payload: ScheduleItemPayload,
): Promise<AdminScheduleItem> {
  const res = await apiRequest<BackendScheduleItem>('/admin/schedule', {
    method: 'POST',
    body: {
      eventId: payload.eventId || null,
      title: payload.title,
      eventDate: payload.date,
      startTime: payload.startTime || null,
      endTime: payload.endTime || null,
      venue: payload.venue || null,
      status: TO_BACKEND_STATUS[payload.status],
      adminNote: payload.adminNote || null,
    },
  })
  return mapSchedule(res)
}

export async function updateAdminScheduleItem(
  scheduleId: string,
  payload: ScheduleItemPayload,
): Promise<AdminScheduleItem> {
  const res = await apiRequest<BackendScheduleItem>(
    `/admin/schedule/${encodeURIComponent(scheduleId)}`,
    {
      method: 'PATCH',
      body: {
        eventId: payload.eventId || null,
        title: payload.title,
        eventDate: payload.date,
        startTime: payload.startTime || null,
        endTime: payload.endTime || null,
        venue: payload.venue || null,
        status: TO_BACKEND_STATUS[payload.status],
        adminNote: payload.adminNote || null,
      },
    },
  )
  return mapSchedule(res)
}

export async function updateAdminScheduleStatus(
  scheduleId: string,
  status: ScheduleItemStatus,
): Promise<AdminScheduleItem> {
  const res = await apiRequest<BackendScheduleItem>(
    `/admin/schedule/${encodeURIComponent(scheduleId)}/status`,
    {
      method: 'PATCH',
      body: { status: TO_BACKEND_STATUS[status] },
    },
  )
  return mapSchedule(res)
}
