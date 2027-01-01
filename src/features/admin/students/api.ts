import { apiRequest } from '../../../lib/api-client'
import type {
  AdminStudent,
  AdminStudentDetail,
  AdminStudentListParams,
  CreateStudentPayload,
  PaginatedResponse,
  StudentGender,
  StudentYear,
  UpdateStudentPayload,
} from './types'

export const adminStudentKeys = {
  all: ['admin', 'students'] as const,
  list: (params: AdminStudentListParams) => ['admin', 'students', 'list', params] as const,
  lookup: (search: string, filters?: { departmentId?: string; year?: string; gender?: string }) =>
    ['admin', 'students', 'lookup', search, filters] as const,
  detail: (studentId: string) => ['admin', 'students', 'detail', studentId] as const,
}

type BackendStudentYear = 'year_1' | 'year_2' | 'year_3' | 'pg_1' | 'pg_2'

interface BackendStudent {
  id: string
  studentCode: string | null
  fullName: string
  departmentId: string
  departmentName?: string
  year: BackendStudentYear
  gender: 'male' | 'female' | 'other' | 'unspecified'
  isActive: boolean
}

const TO_BACKEND_YEAR: Record<StudentYear, BackendStudentYear> = {
  '1': 'year_1',
  '2': 'year_2',
  '3': 'year_3',
  PG1: 'pg_1',
  PG2: 'pg_2',
}

const FROM_BACKEND_YEAR: Record<BackendStudentYear, StudentYear> = {
  year_1: '1',
  year_2: '2',
  year_3: '3',
  pg_1: 'PG1',
  pg_2: 'PG2',
}

function mapStudent(s: BackendStudent): AdminStudent {
  return {
    studentId: s.id,
    fullName: s.fullName,
    studentCode: s.studentCode ?? undefined,
    departmentId: s.departmentId,
    departmentName: s.departmentName ?? '',
    year: FROM_BACKEND_YEAR[s.year] ?? '1',
    gender: (s.gender === 'unspecified' ? 'other' : s.gender) as StudentGender,
    active: s.isActive,
  }
}

export async function fetchAdminStudents(
  params: AdminStudentListParams = {},
): Promise<PaginatedResponse<AdminStudent>> {
  const res = await apiRequest<{ items: BackendStudent[] }>('/admin/students', {
    params: {
      q: params.search,
      departmentId: params.departmentId,
      year: params.year ? TO_BACKEND_YEAR[params.year] : undefined,
      gender: params.gender,
      isActive: params.active,
    },
  })
  const items = (res.items ?? []).map(mapStudent)
  const page = params.page ?? 1
  const pageSize = params.pageSize ?? 20
  const start = (page - 1) * pageSize
  return {
    items: items.slice(start, start + pageSize),
    total: items.length,
    page,
    pageSize,
    totalPages: Math.max(1, Math.ceil(items.length / pageSize)),
  }
}

export async function lookupAdminStudents(
  search: string,
  filters?: { departmentId?: string; year?: string; gender?: string },
): Promise<AdminStudent[]> {
  const res = await apiRequest<{ items: BackendStudent[] }>(
    '/admin/students/lookup',
    {
      params: {
        q: search.trim() || undefined,
        departmentId: filters?.departmentId,
        year: filters?.year
          ? TO_BACKEND_YEAR[filters.year as StudentYear]
          : undefined,
        gender: filters?.gender,
      },
    },
  )
  return (res.items ?? []).map(mapStudent).slice(0, 15)
}

export async function fetchAdminStudentDetail(
  studentId: string,
): Promise<AdminStudentDetail> {
  const s = await apiRequest<BackendStudent>(
    `/admin/students/${encodeURIComponent(studentId)}`,
  )
  return {
    ...mapStudent(s),
    participations: [],
    achievements: [],
  }
}

export async function createAdminStudent(
  payload: CreateStudentPayload,
): Promise<AdminStudent> {
  const res = await apiRequest<BackendStudent | { student: BackendStudent }>(
    '/admin/students',
    {
      method: 'POST',
      body: {
        fullName: payload.fullName,
        studentCode: payload.studentCode || null,
        departmentId: payload.departmentId,
        year: TO_BACKEND_YEAR[payload.year],
        gender: payload.gender,
      },
    },
  )
  const created = 'student' in res ? res.student : res
  return mapStudent(created)
}

export async function updateAdminStudent(
  studentId: string,
  payload: UpdateStudentPayload,
): Promise<AdminStudent> {
  const res = await apiRequest<BackendStudent>(
    `/admin/students/${encodeURIComponent(studentId)}`,
    {
      method: 'PATCH',
      body: {
        ...(payload.fullName !== undefined ? { fullName: payload.fullName } : {}),
        ...(payload.studentCode !== undefined
          ? { studentCode: payload.studentCode || null }
          : {}),
        ...(payload.departmentId !== undefined
          ? { departmentId: payload.departmentId }
          : {}),
        ...(payload.year !== undefined ? { year: TO_BACKEND_YEAR[payload.year] } : {}),
        ...(payload.gender !== undefined ? { gender: payload.gender } : {}),
      },
    },
  )
  return mapStudent(res)
}

export async function deactivateAdminStudent(
  studentId: string,
): Promise<AdminStudent> {
  const res = await apiRequest<BackendStudent>(
    `/admin/students/${encodeURIComponent(studentId)}/status`,
    {
      method: 'PATCH',
      body: { isActive: false },
    },
  )
  return mapStudent(res)
}
