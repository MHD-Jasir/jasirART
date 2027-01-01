import { apiRequest } from '../../../lib/api-client'
import type { AdminDashboardSummary } from './types'

export const adminDashboardKeys = {
  summary: ['admin', 'dashboard', 'summary'] as const,
}

export async function fetchAdminDashboardSummary(): Promise<AdminDashboardSummary> {
  const [eventsRes, deptsRes, studentsRes, scheduleRes, announcementsRes] =
    await Promise.all([
      apiRequest<{
        items: Array<{
          id: string
          isActive: boolean
          resultStatus?: string
        }>
      }>('/admin/events'),
      apiRequest<{ items: Array<{ id: string; isActive: boolean }> }>(
        '/admin/departments',
      ),
      apiRequest<{ items: Array<{ id: string; isActive: boolean }> }>(
        '/admin/students',
      ),
      apiRequest<{
        items: Array<{
          id: string
          title: string
          eventDate: string
          startTime: string | null
          venue: string | null
          status: string
        }>
      }>('/schedule'),
      apiRequest<{
        items: Array<{
          id: string
          title: string
          publishedAt: string | null
          createdAt: string
        }>
      }>('/announcements'),
    ])

  const events = eventsRes.items ?? []
  const depts = deptsRes.items ?? []
  const students = studentsRes.items ?? []
  const schedule = scheduleRes.items ?? []
  const announcements = announcementsRes.items ?? []

  return {
    totalActiveStudents: students.filter((s) => s.isActive).length,
    totalActiveDepartments: depts.filter((d) => d.isActive).length,
    totalActiveEvents: events.filter((e) => e.isActive).length,
    publishedResultsCount: events.filter((e) => e.resultStatus === 'published')
      .length,
    draftResultsRequiringReviewCount: events.filter(
      (e) => e.resultStatus === 'none',
    ).length,
    recentAnnouncements: announcements.slice(0, 5).map((a) => ({
      announcementId: a.id,
      title: a.title,
      publishedAt: a.publishedAt ?? a.createdAt,
    })),
    upcomingScheduleItems: schedule.slice(0, 5).map((s) => ({
      scheduleId: s.id,
      title: s.title,
      date: s.eventDate,
      startTime: s.startTime ?? '',
      venue: s.venue ?? 'TBA',
      status: s.status,
    })),
  }
}
