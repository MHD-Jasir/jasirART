import { apiRequest } from '../../../lib/api-client'
import type { StudentYear } from '../students/types'
import type {
  AdminResultRevision,
  RecallResultPayload,
  ResultHistoryEntry,
  ResultRevisionStatus,
  ResultValidationPreview,
  ResultWinnerItem,
  SaveResultDraftPayload,
} from './types'

export const adminResultKeys = {
  all: ['admin', 'results'] as const,
  byEvent: (eventId: string) => ['admin', 'events', eventId, 'results'] as const,
  revision: (revisionId: string) => ['admin', 'results', revisionId] as const,
  history: (revisionId: string) =>
    ['admin', 'results', revisionId, 'history'] as const,
}

interface BackendEventSummary {
  id: string
  name: string
  participationType: 'individual' | 'group'
  stageType: 'onstage' | 'offstage'
}

interface BackendResultWinner {
  id: string
  revisionId: string
  entryId: string
  position: 1 | 2 | 3
  entryLabel: string | null
  departmentId: string
  departmentName: string
  members: Array<{
    studentId: string
    fullName: string
    year: string
  }>
  individualPoints: number
  departmentPoints: number
  recall?: {
    id: string
    reasonCode: string
    justification: string
    recalledBy: string
    recalledAt: string
    restoredAt: string | null
    restoredBy: string | null
  } | null
}

interface BackendResultRevision {
  id: string
  eventId: string
  revisionNumber: number
  status: 'draft' | 'published' | 'recalled' | 'superseded'
  notes: string | null
  createdBy: string
  publishedBy: string | null
  publishedAt: string | null
  recalledBy: string | null
  recalledAt: string | null
  recallReasonCode: string | null
  recallJustification: string | null
  supersedesRevisionId: string | null
  winners: BackendResultWinner[]
  createdAt: string
  updatedAt: string
}

const FROM_BACKEND_YEAR: Record<string, StudentYear> = {
  year_1: '1',
  year_2: '2',
  year_3: '3',
  pg_1: 'PG1',
  pg_2: 'PG2',
}

function mapStatus(s: BackendResultRevision['status']): ResultRevisionStatus {
  switch (s) {
    case 'published':
      return 'Published'
    case 'recalled':
      return 'Recalled'
    case 'superseded':
      return 'Superseded'
    case 'draft':
    default:
      return 'Draft'
  }
}

function mapWinner(
  w: BackendResultWinner,
  participationType: 'individual' | 'group',
): ResultWinnerItem {
  const isRecalled = Boolean(w.recall && !w.recall.restoredAt)
  return {
    winnerId: w.id,
    entryId: w.entryId,
    position: w.position,
    departmentId: w.departmentId,
    departmentName: w.departmentName,
    participationType,
    members: (w.members ?? []).map((m) => ({
      studentId: m.studentId,
      fullName: m.fullName,
      year: FROM_BACKEND_YEAR[m.year] ?? '1',
    })),
    status: isRecalled ? 'recalled' : 'active',
    canRestore: isRecalled,
  }
}

function mapRevision(
  r: BackendResultRevision,
  ev?: BackendEventSummary,
): AdminResultRevision {
  const participationType = ev?.participationType ?? 'individual'
  return {
    revisionId: r.id,
    eventId: r.eventId,
    eventName: ev?.name ?? 'Program',
    participationType,
    stageType: ev?.stageType ?? 'onstage',
    revisionNumber: r.revisionNumber,
    status: mapStatus(r.status),
    withdrawnFromPublic: r.status === 'recalled',
    winners: (r.winners ?? []).map((w) => mapWinner(w, participationType)),
    notAwardedPositions: [],
    publishedAt: r.publishedAt,
    createdBy: r.createdBy,
    updatedAt: r.updatedAt,
  }
}

export async function fetchAllAdminRevisions(): Promise<AdminResultRevision[]> {
  const eventsRes = await apiRequest<{ items: BackendEventSummary[] }>(
    '/admin/events',
  )
  const events = eventsRes.items ?? []
  const perEvent = await Promise.all(
    events.map(async (ev) => {
      try {
        const res = await apiRequest<{ items: BackendResultRevision[] }>(
          `/admin/events/${encodeURIComponent(ev.id)}/results`,
        )
        return (res.items ?? []).map((r) => mapRevision(r, ev))
      } catch {
        return []
      }
    }),
  )
  return perEvent
    .flat()
    .sort((a, b) => (b.updatedAt ?? '').localeCompare(a.updatedAt ?? ''))
}

export async function fetchEventResultRevisions(
  eventId: string,
): Promise<AdminResultRevision[]> {
  const [ev, revRes] = await Promise.all([
    apiRequest<BackendEventSummary>(
      `/admin/events/${encodeURIComponent(eventId)}`,
    ),
    apiRequest<{ items: BackendResultRevision[] }>(
      `/admin/events/${encodeURIComponent(eventId)}/results`,
    ),
  ])
  return (revRes.items ?? []).map((r) => mapRevision(r, ev))
}

export async function createResultDraft(
  eventId: string,
): Promise<AdminResultRevision> {
  const [ev, rev] = await Promise.all([
    apiRequest<BackendEventSummary>(
      `/admin/events/${encodeURIComponent(eventId)}`,
    ),
    apiRequest<BackendResultRevision>(
      `/admin/events/${encodeURIComponent(eventId)}/results`,
      { method: 'POST', body: {} },
    ),
  ])
  return mapRevision(rev, ev)
}

export async function createCorrectionRevision(
  revisionId: string,
): Promise<AdminResultRevision> {
  const rev = await apiRequest<BackendResultRevision>(
    `/admin/results/${encodeURIComponent(revisionId)}/correct`,
    { method: 'POST' },
  )
  const ev = await apiRequest<BackendEventSummary>(
    `/admin/events/${encodeURIComponent(rev.eventId)}`,
  )
  return mapRevision(rev, ev)
}

export async function fetchResultRevision(
  revisionId: string,
): Promise<AdminResultRevision> {
  const rev = await apiRequest<BackendResultRevision>(
    `/admin/results/${encodeURIComponent(revisionId)}`,
  )
  const ev = await apiRequest<BackendEventSummary>(
    `/admin/events/${encodeURIComponent(rev.eventId)}`,
  )
  return mapRevision(rev, ev)
}

export async function saveResultDraft(
  revisionId: string,
  payload: SaveResultDraftPayload,
): Promise<AdminResultRevision> {
  const rev = await apiRequest<BackendResultRevision>(
    `/admin/results/${encodeURIComponent(revisionId)}/winners`,
    {
      method: 'PUT',
      body: {
        winners: payload.winners.map((w) => ({
          entryId: w.entryId,
          position: w.position,
        })),
      },
    },
  )
  const ev = await apiRequest<BackendEventSummary>(
    `/admin/events/${encodeURIComponent(rev.eventId)}`,
  )
  return mapRevision(rev, ev)
}

export async function validateResultRevision(
  revisionId: string,
): Promise<ResultValidationPreview> {
  const res = await apiRequest<{
    valid: boolean
    errors: string[]
    warnings?: string[]
    preview?: {
      winners?: Array<{
        winnerId?: string
        position: 1 | 2 | 3
        label?: string
        departmentName: string
        individualPoints?: number
        departmentPoints?: number
      }>
      totalDepartmentPoints?: number
    }
  }>(`/admin/results/${encodeURIComponent(revisionId)}/validate`, {
    method: 'POST',
  })

  const scoreRows = (res.preview?.winners ?? []).map((w, idx) => ({
    winnerId: w.winnerId ?? String(idx),
    position: w.position,
    label: w.label ?? w.departmentName,
    departmentName: w.departmentName,
    individualPointsPerMember: w.individualPoints ?? 0,
    departmentPoints: w.departmentPoints ?? 0,
    aggregatePoints: w.departmentPoints ?? 0,
  }))

  return {
    valid: res.valid,
    warnings: res.warnings ?? [],
    errors: res.errors ?? [],
    scoreRows,
    totalPointsDistributed:
      res.preview?.totalDepartmentPoints ??
      scoreRows.reduce((sum, r) => sum + r.aggregatePoints, 0),
  }
}

export async function publishResultRevision(
  revisionId: string,
): Promise<AdminResultRevision> {
  const rev = await apiRequest<BackendResultRevision>(
    `/admin/results/${encodeURIComponent(revisionId)}/publish`,
    { method: 'POST' },
  )
  const ev = await apiRequest<BackendEventSummary>(
    `/admin/events/${encodeURIComponent(rev.eventId)}`,
  )
  return mapRevision(rev, ev)
}

export async function bulkPublishResultRevisions(
  revisionIds: string[],
): Promise<{ publishedCount: number }> {
  let publishedCount = 0
  for (const id of revisionIds) {
    await publishResultRevision(id)
    publishedCount += 1
  }
  return { publishedCount }
}

function toBackendRecallReason(reason: RecallResultPayload['reason']): string {
  switch (reason) {
    case 'Incorrect winner information':
      return 'incorrect_winner_information'
    case 'Incorrect position/ranking':
      return 'scoring_or_tabulation_error'
    case 'Incorrect student or group members':
      return 'ineligible_participant'
    case 'Incorrect department information':
      return 'wrong_event_or_category'
    case 'Incorrect points calculation':
      return 'scoring_or_tabulation_error'
    default:
      return 'administrative_review'
  }
}

export async function withdrawResultFromPublic(
  revisionId: string,
): Promise<AdminResultRevision> {
  return recallWholeResult(revisionId, {
    reason: 'Other',
    justification: 'Temporarily withdrawn from public portal by administrator.',
  })
}

export async function recallWholeResult(
  revisionId: string,
  payload: RecallResultPayload,
): Promise<AdminResultRevision> {
  const rev = await apiRequest<BackendResultRevision>(
    `/admin/results/${encodeURIComponent(revisionId)}/recall`,
    {
      method: 'POST',
      body: {
        reasonCode: toBackendRecallReason(payload.reason),
        justification: payload.justification,
        confirmation: true,
      },
    },
  )
  const ev = await apiRequest<BackendEventSummary>(
    `/admin/events/${encodeURIComponent(rev.eventId)}`,
  )
  return mapRevision(rev, ev)
}

export async function recallSingleWinner(
  revisionId: string,
  winnerId: string,
  payload: RecallResultPayload,
): Promise<AdminResultRevision> {
  const rev = await apiRequest<BackendResultRevision>(
    `/admin/results/${encodeURIComponent(revisionId)}/winners/${encodeURIComponent(winnerId)}/recall`,
    {
      method: 'POST',
      body: {
        reasonCode: toBackendRecallReason(payload.reason),
        justification: payload.justification,
        confirmation: true,
      },
    },
  )
  const ev = await apiRequest<BackendEventSummary>(
    `/admin/events/${encodeURIComponent(rev.eventId)}`,
  )
  return mapRevision(rev, ev)
}

export async function restoreRecalledWinner(
  revisionId: string,
  winnerId: string,
): Promise<AdminResultRevision> {
  const rev = await apiRequest<BackendResultRevision>(
    `/admin/results/${encodeURIComponent(revisionId)}/winners/${encodeURIComponent(winnerId)}/restore`,
    { method: 'POST' },
  )
  const ev = await apiRequest<BackendEventSummary>(
    `/admin/events/${encodeURIComponent(rev.eventId)}`,
  )
  return mapRevision(rev, ev)
}

export async function fetchResultHistory(
  revisionId: string,
): Promise<ResultHistoryEntry[]> {
  const res = await apiRequest<{
    revision: BackendResultRevision
    eventRevisions: BackendResultRevision[]
  }>(`/admin/results/${encodeURIComponent(revisionId)}/history`)

  return (res.eventRevisions ?? []).map((r) => ({
    historyId: r.id,
    revisionId: r.id,
    revisionNumber: r.revisionNumber,
    action: r.status.toUpperCase(),
    affectedScope: 'revision',
    reason: r.recallReasonCode ?? undefined,
    justification: r.recallJustification ?? undefined,
    actor: r.publishedBy ?? r.recalledBy ?? r.createdBy,
    timestamp: r.updatedAt,
  }))
}
