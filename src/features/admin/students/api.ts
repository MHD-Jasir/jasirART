import { isApiConfigured } from '../../../config/env'
import { apiRequest } from '../../../lib/api-client'
import { isDevPreviewSessionActive } from '../auth/dev-preview'
import { loadDevStore, makeDevId, updateDevStore } from '../dev-store'
import type {
  AdminStudent,
  AdminStudentDetail,
  AdminStudentListParams,
  CreateStudentPayload,
  PaginatedResponse,
  UpdateStudentPayload,
} from './types'

export const adminStudentKeys = {
  all: ['admin', 'students'] as const,
  list: (params: AdminStudentListParams) => ['admin', 'students', 'list', params] as const,
  lookup: (search: string, filters?: { departmentId?: string; year?: string; gender?: string }) =>
    ['admin', 'students', 'lookup', search, filters] as const,
  detail: (studentId: string) => ['admin', 'students', 'detail', studentId] as const,
}

export async function fetchAdminStudents(
  params: AdminStudentListParams = {},
): Promise<PaginatedResponse<AdminStudent>> {
  if (!isApiConfigured && isDevPreviewSessionActive()) {
    const store = loadDevStore()
    const filtered = store.students.filter((s) => {
      if (params.search) {
        const q = params.search.toLowerCase()
        if (
          !s.fullName.toLowerCase().includes(q) &&
          !(s.studentCode ?? '').toLowerCase().includes(q)
        ) {
          return false
        }
      }
      if (params.departmentId && s.departmentId !== params.departmentId) {
        return false
      }
      if (params.year && s.year !== params.year) return false
      if (params.gender && s.gender !== params.gender) return false
      return true
    })
    const page = params.page ?? 1
    const pageSize = params.pageSize ?? 20
    const start = (page - 1) * pageSize
    return {
      items: filtered.slice(start, start + pageSize),
      total: filtered.length,
      page,
      pageSize,
      totalPages: Math.max(1, Math.ceil(filtered.length / pageSize)),
    }
  }
  return apiRequest<PaginatedResponse<AdminStudent>>('/admin/students', {
    params: {
      search: params.search,
      departmentId: params.departmentId,
      year: params.year,
      gender: params.gender,
      active: params.active,
      page: params.page,
      pageSize: params.pageSize,
      sortBy: params.sortBy,
      sortOrder: params.sortOrder,
    },
  })
}

export async function lookupAdminStudents(
  search: string,
  filters?: { departmentId?: string; year?: string; gender?: string },
): Promise<AdminStudent[]> {
  const res = await fetchAdminStudents({
    search: search.trim() || undefined,
    departmentId: filters?.departmentId,
    year: (filters?.year as AdminStudentListParams['year']) || undefined,
    gender: (filters?.gender as AdminStudentListParams['gender']) || undefined,
    active: 'true',
    page: 1,
    pageSize: 15,
  })
  return res.items
}

export async function fetchAdminStudentDetail(
  studentId: string,
): Promise<AdminStudentDetail> {
  if (!isApiConfigured && isDevPreviewSessionActive()) {
    const store = loadDevStore()
    const student = store.students.find((s) => s.studentId === studentId)
    if (!student) throw new Error('Student not found.')
    const participations = store.entries
      .filter((e) => e.members.some((m) => m.studentId === studentId))
      .map((e) => {
        const ev = store.events.find((evItem) => evItem.eventId === e.eventId)
        return {
          entryId: e.entryId,
          eventId: e.eventId,
          eventName: ev?.name ?? e.eventId,
          participationType: e.participationType,
          stageType: ev?.stageType ?? ('onstage' as const),
        }
      })
    const achievements = store.revisions
      .filter((r) => r.status === 'Published' && !r.withdrawnFromPublic)
      .flatMap((r) =>
        r.winners
          .filter(
            (w) =>
              w.status !== 'recalled' &&
              w.members.some((m) => m.studentId === studentId),
          )
          .map((w) => ({
            eventId: r.eventId,
            eventName: r.eventName,
            position: w.position,
            pointsEarned: 0,
            status: r.status,
          })),
      )
    return {
      ...student,
      participations,
      achievements,
    }
  }
  return apiRequest<AdminStudentDetail>(
    `/admin/students/${encodeURIComponent(studentId)}`,
  )
}

export async function createAdminStudent(
  payload: CreateStudentPayload,
): Promise<AdminStudent> {
  if (!isApiConfigured && isDevPreviewSessionActive()) {
    const store = loadDevStore()
    const dept = store.departments.find(
      (d) => d.departmentId === payload.departmentId,
    )
    if (!dept) throw new Error('Selected department was not found.')
    const created: AdminStudent = {
      studentId: makeDevId('stu'),
      fullName: payload.fullName,
      studentCode: payload.studentCode,
      departmentId: dept.departmentId,
      departmentName: dept.name,
      year: payload.year,
      gender: payload.gender,
      active: true,
    }
    updateDevStore((prev) => ({
      ...prev,
      students: [created, ...prev.students],
    }))
    return created
  }
  return apiRequest<AdminStudent>('/admin/students', {
    method: 'POST',
    body: payload,
  })
}

export async function updateAdminStudent(
  studentId: string,
  payload: UpdateStudentPayload,
): Promise<AdminStudent> {
  if (!isApiConfigured && isDevPreviewSessionActive()) {
    const store = loadDevStore()
    const dept = payload.departmentId
      ? store.departments.find((d) => d.departmentId === payload.departmentId)
      : undefined
    let updated: AdminStudent | undefined
    updateDevStore((prev) => ({
      ...prev,
      students: prev.students.map((s) => {
        if (s.studentId !== studentId) return s
        updated = {
          ...s,
          ...payload,
          departmentName: dept ? dept.name : s.departmentName,
        }
        return updated
      }),
    }))
    if (!updated) throw new Error('Student not found.')
    return updated
  }
  return apiRequest<AdminStudent>(
    `/admin/students/${encodeURIComponent(studentId)}`,
    {
      method: 'PATCH',
      body: payload,
    },
  )
}

export async function deactivateAdminStudent(
  studentId: string,
): Promise<AdminStudent> {
  return apiRequest<AdminStudent>(
    `/admin/students/${encodeURIComponent(studentId)}/deactivate`,
    {
      method: 'POST',
    },
  )
}
