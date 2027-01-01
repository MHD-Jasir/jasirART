import { env } from '../../../config/env'
import { apiRequest } from '../../../lib/api-client'
import type { PosterTemplateLayout } from '../../admin/templates/types'
import type {
  PublicEventResultDetail,
  PublicResultSummary,
  ResultPositionGroup,
  ResultsFilterParams,
} from './types'

export const resultsKeys = {
  all: ['results'] as const,
  list: (filters: ResultsFilterParams) => ['results', filters] as const,
  detail: (eventId: string) => ['publicResult', eventId] as const,
}

interface BackendFestivalEvent {
  id: string
  code: string | null
  name: string
  participationType: 'individual' | 'group'
  stageType: 'onstage' | 'offstage'
  description: string | null
  isActive: boolean
  resultStatus?: 'none' | 'published' | 'withdrawn'
  createdAt: string
  updatedAt: string
}

interface BackendPublicPosterData {
  revisionId: string
  eventId: string
  eventName: string
  participationType: 'individual' | 'group'
  stageType: 'onstage' | 'offstage'
  publishedAt: string | null
  placements: Array<{
    position: 1 | 2 | 3
    positionLabel: '1st' | '2nd' | '3rd'
    entries: Array<{
      departmentName: string
      members: Array<{
        fullName: string
        year: string
        yearLabel: string
      }>
      displayText: string
    }>
  }>
}

interface BackendPublicEventDetail {
  id: string
  code: string | null
  name: string
  participationType: 'individual' | 'group'
  stageType: 'onstage' | 'offstage'
  description: string | null
  resultStatus: 'none' | 'published' | 'withdrawn'
  publishedResult: BackendPublicPosterData | null
  withdrawalNotice: string | null
}

interface BackendResultTemplate {
  id: string
  assetUrl: string
  imageWidth: number
  imageHeight: number
  layoutConfig: PosterTemplateLayout
}

export async function fetchPublicResults(
  filters: ResultsFilterParams = {},
): Promise<PublicResultSummary[]> {
  const res = await apiRequest<{ items: BackendFestivalEvent[] }>('/events')
  const published = (res.items ?? [])
    .filter((ev) => ev.resultStatus === 'published')
    .map<PublicResultSummary>((ev) => ({
      eventId: ev.id,
      eventName: ev.name,
      classification: ev.participationType,
      stageType: ev.stageType,
      category: ev.stageType === 'onstage' ? 'On-Stage' : 'Off-Stage',
      status: 'published',
      publishedAt: ev.updatedAt,
    }))

  return published.filter((item) => {
    if (
      filters.search &&
      !item.eventName.toLowerCase().includes(filters.search.toLowerCase())
    ) {
      return false
    }
    if (filters.category && item.category !== filters.category) return false
    if (filters.stageType && item.stageType !== filters.stageType) return false
    if (
      filters.classification &&
      item.classification !== filters.classification
    ) {
      return false
    }
    return true
  })
}

export async function fetchPublicResultDetail(
  eventId: string,
): Promise<PublicEventResultDetail> {
  const detail = await apiRequest<BackendPublicEventDetail>(
    `/events/${encodeURIComponent(eventId)}`,
  )

  let template: BackendResultTemplate | null = null
  if (detail.resultStatus === 'published' && detail.publishedResult) {
    try {
      template = await apiRequest<BackendResultTemplate>('/result-template')
    } catch {
      template = null
    }
  }

  const positions: ResultPositionGroup[] = (
    detail.publishedResult?.placements ?? []
  ).map((p) => ({
    position: p.position,
    label:
      p.position === 1
        ? '1st Place'
        : p.position === 2
          ? '2nd Place'
          : '3rd Place',
    winners: p.entries.map((entry, idx) => ({
      entryId: `${p.position}-${idx}`,
      departmentName: entry.departmentName,
      students: entry.members.map((m, mIdx) => ({
        studentId: `${p.position}-${idx}-${mIdx}`,
        name: m.fullName,
        departmentName: entry.departmentName,
        year: m.yearLabel,
      })),
    })),
  }))

  const apiBase = env.VITE_API_BASE_URL.replace(/\/+$/, '')

  return {
    eventId: detail.id,
    eventName: detail.name,
    classification: detail.participationType,
    stageType: detail.stageType,
    category: detail.stageType === 'onstage' ? 'On-Stage' : 'Off-Stage',
    status: detail.resultStatus === 'withdrawn' ? 'recalled' : 'published',
    publishedAt: detail.publishedResult?.publishedAt ?? undefined,
    recalledMessage: detail.withdrawalNotice ?? undefined,
    positions,
    poster:
      detail.resultStatus === 'published' && detail.publishedResult
        ? {
            available: true,
            templateId: template?.id,
            downloadUrl: `${apiBase}/events/${encodeURIComponent(detail.id)}/poster.png`,
            festivalDate: detail.publishedResult.publishedAt ?? undefined,
            template: template
              ? {
                  imageUrl: template.assetUrl,
                  width: template.imageWidth,
                  height: template.imageHeight,
                  layout: template.layoutConfig,
                }
              : undefined,
          }
        : undefined,
  }
}
