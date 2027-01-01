import { apiRequest } from '../../../lib/api-client'
import type { StudentYear } from '../students/types'
import type {
  AdminEvent,
  AdminEventEntry,
  AdminEventListParams,
  CreateGroupEntryPayload,
  CreateIndividualEntryPayload,
  CreateProgramPayload,
  UpdateProgramPayload,
} from './types'

export const adminEventKeys = {
  all: ['admin', 'events'] as const,
  list: (params: AdminEventListParams) => ['admin', 'events', 'list', params] as const,
  detail: (eventId: string) => ['admin', 'events', 'detail', eventId] as const,
  entries: (eventId: string) => ['admin', 'events', 'entries', eventId] as const,
}

interface BackendEvent {
  id: string
  code: string | null
  name: string
  participationType: 'individual' | 'group'
  stageType: 'onstage' | 'offstage'
  description: string | null
  isActive: boolean
  sourceType: 'manual' | 'json_import'
  resultStatus?: 'none' | 'published' | 'withdrawn'
  entries?: BackendEventEntry[]
  createdAt: string
  updatedAt: string
}

interface BackendEventEntry {
  id: string
  eventId: string
  entryLabel: string | null
  departmentId: string
  departmentName?: string
  members: Array<{
    studentId: string
    fullName: string
    year: 'year_1' | 'year_2' | 'year_3' | 'pg_1' | 'pg_2'
    gender: string
    departmentId: string
  }>
  createdAt: string
}

const FROM_BACKEND_YEAR: Record<string, StudentYear> = {
  year_1: '1',
  year_2: '2',
  year_3: '3',
  pg_1: 'PG1',
  pg_2: 'PG2',
}

function mapEvent(ev: BackendEvent): AdminEvent {
  return {
    eventId: ev.id,
    name: ev.name,
    code: ev.code ?? undefined,
    participationType: ev.participationType,
    stageType: ev.stageType,
    source: ev.sourceType === 'json_import' ? 'imported' : 'manual',
    active: ev.isActive,
    description: ev.description ?? undefined,
    publishedResultStatus:
      ev.resultStatus === 'published'
        ? 'Published'
        : ev.resultStatus === 'withdrawn'
          ? 'Recalled'
          : null,
    entriesCount: ev.entries?.length,
    createdAt: ev.createdAt,
    updatedAt: ev.updatedAt,
  }
}

function mapEntry(e: BackendEventEntry): AdminEventEntry {
  return {
    entryId: e.id,
    eventId: e.eventId,
    participationType: e.members.length > 1 ? 'group' : 'individual',
    departmentId: e.departmentId,
    departmentName: e.departmentName ?? '',
    teamName: e.entryLabel ?? undefined,
    members: (e.members ?? []).map((m) => ({
      studentId: m.studentId,
      fullName: m.fullName,
      departmentId: m.departmentId,
      departmentName: e.departmentName ?? '',
      year: FROM_BACKEND_YEAR[m.year] ?? '1',
    })),
    createdAt: e.createdAt,
  }
}

export async function fetchAdminEvents(
  params: AdminEventListParams = {},
): Promise<AdminEvent[]> {
  const res = await apiRequest<{ items: BackendEvent[] }>('/admin/events')
  const mapped = (res.items ?? []).map(mapEvent)
  return mapped.filter((ev) => {
    if (params.search) {
      const q = params.search.toLowerCase()
      if (
        !ev.name.toLowerCase().includes(q) &&
        !(ev.code ?? '').toLowerCase().includes(q)
      ) {
        return false
      }
    }
    if (params.stageType && ev.stageType !== params.stageType) return false
    if (
      params.participationType &&
      ev.participationType !== params.participationType
    ) {
      return false
    }
    if (params.active === 'true' && !ev.active) return false
    if (params.active === 'false' && ev.active) return false
    return true
  })
}

export async function fetchAdminEventDetail(
  eventId: string,
): Promise<AdminEvent> {
  const ev = await apiRequest<BackendEvent>(
    `/admin/events/${encodeURIComponent(eventId)}`,
  )
  return mapEvent(ev)
}

export async function createProgram(
  payload: CreateProgramPayload,
): Promise<AdminEvent> {
  const res = await apiRequest<BackendEvent>('/admin/events', {
    method: 'POST',
    body: {
      code: payload.code || null,
      name: payload.name,
      participationType: payload.participationType,
      stageType: payload.stageType,
      description: payload.description || null,
    },
  })
  return mapEvent(res)
}

export const createOnstageEvent = createProgram

export async function updateAdminEvent(
  eventId: string,
  payload: UpdateProgramPayload,
): Promise<AdminEvent> {
  const res = await apiRequest<BackendEvent>(
    `/admin/events/${encodeURIComponent(eventId)}`,
    {
      method: 'PATCH',
      body: {
        ...(payload.code !== undefined ? { code: payload.code || null } : {}),
        ...(payload.name !== undefined ? { name: payload.name } : {}),
        ...(payload.description !== undefined
          ? { description: payload.description || null }
          : {}),
      },
    },
  )
  return mapEvent(res)
}

export async function setAdminEventStatus(
  eventId: string,
  active: boolean,
): Promise<AdminEvent> {
  const res = await apiRequest<BackendEvent>(
    `/admin/events/${encodeURIComponent(eventId)}/status`,
    {
      method: 'PATCH',
      body: { isActive: active },
    },
  )
  return mapEvent(res)
}

export async function fetchEventEntries(
  eventId: string,
): Promise<AdminEventEntry[]> {
  const res = await apiRequest<{ items: BackendEventEntry[] }>(
    `/admin/events/${encodeURIComponent(eventId)}/entries`,
  )
  return (res.items ?? []).map(mapEntry)
}

export async function createIndividualEntry(
  eventId: string,
  payload: CreateIndividualEntryPayload & { departmentId?: string },
): Promise<AdminEventEntry> {
  let departmentId = payload.departmentId
  if (!departmentId) {
    const student = await apiRequest<{ departmentId: string }>(
      `/admin/students/${encodeURIComponent(payload.studentId)}`,
    )
    departmentId = student.departmentId
  }
  const res = await apiRequest<BackendEventEntry>(
    `/admin/events/${encodeURIComponent(eventId)}/entries`,
    {
      method: 'POST',
      body: {
        departmentId,
        memberStudentIds: [payload.studentId],
      },
    },
  )
  return mapEntry(res)
}

export async function createGroupEntry(
  eventId: string,
  payload: CreateGroupEntryPayload,
): Promise<AdminEventEntry> {
  const res = await apiRequest<BackendEventEntry>(
    `/admin/events/${encodeURIComponent(eventId)}/entries`,
    {
      method: 'POST',
      body: {
        entryLabel: payload.teamName || null,
        departmentId: payload.departmentId,
        memberStudentIds: payload.memberStudentIds,
      },
    },
  )
  return mapEntry(res)
}

export async function removeEventEntry(
  _eventId: string,
  entryId: string,
): Promise<void> {
  await apiRequest<void>(`/admin/entries/${encodeURIComponent(entryId)}`, {
    method: 'DELETE',
  })
}

export async function removeGroupEntryMember(
  _eventId: string,
  entryId: string,
  studentId: string,
): Promise<AdminEventEntry> {
  const current = await apiRequest<BackendEventEntry>(
    `/admin/entries/${encodeURIComponent(entryId)}`,
  )
  const remaining = current.members
    .map((m) => m.studentId)
    .filter((id) => id !== studentId)
  const res = await apiRequest<BackendEventEntry>(
    `/admin/entries/${encodeURIComponent(entryId)}/members`,
    {
      method: 'PUT',
      body: { memberStudentIds: remaining },
    },
  )
  return mapEntry(res)
}
