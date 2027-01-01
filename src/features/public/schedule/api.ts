import { apiRequest } from '../../../lib/api-client'
import type { ScheduleItem, ScheduleItemStatus } from './types'

export const scheduleKeys = {
  all: ['schedule'] as const,
}

interface BackendScheduleItem {
  id: string
  eventId: string | null
  title: string
  eventDate: string
  startTime: string | null
  endTime: string | null
  venue: string | null
  status: 'scheduled' | 'ongoing' | 'delayed' | 'completed' | 'cancelled'
  stageType?: 'onstage' | 'offstage' | null
}

function mapStatus(status: BackendScheduleItem['status']): ScheduleItemStatus {
  switch (status) {
    case 'ongoing':
      return 'Ongoing'
    case 'delayed':
    case 'cancelled':
      return 'Delayed'
    case 'completed':
      return 'Completed'
    case 'scheduled':
    default:
      return 'Upcoming'
  }
}

export async function fetchSchedule(): Promise<ScheduleItem[]> {
  const res = await apiRequest<{ items: BackendScheduleItem[] }>('/schedule')
  return (res.items ?? []).map((item) => ({
    scheduleId: item.id,
    eventId: item.eventId ?? undefined,
    title: item.title,
    date: item.eventDate,
    startTime: item.startTime ?? undefined,
    endTime: item.endTime ?? undefined,
    venue: item.venue || 'TBA',
    status: mapStatus(item.status),
    stageType: item.stageType ?? undefined,
  }))
}
