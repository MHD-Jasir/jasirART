import { apiDownloadBlob, apiRequest } from '../../../lib/api-client'
import type {
  DepartmentLeaderboardRow,
  IndividualLeaderboardFilter,
  IndividualLeaderboardParams,
  IndividualLeaderboardRow,
} from './types'

export const leaderboardKeys = {
  departments: ['departmentLeaderboard'] as const,
  individuals: (params: IndividualLeaderboardParams) =>
    ['individualLeaderboard', params] as const,
}

interface BackendIndividualLeaderboardRow {
  rank: number
  studentId: string
  fullName: string
  departmentId: string
  departmentName: string
  year: string
  gender: string
  points: number
}

const YEAR_LABELS: Record<string, string> = {
  year_1: 'UG I',
  year_2: 'UG II',
  year_3: 'UG III',
  pg_1: 'PG I',
  pg_2: 'PG II',
}

export async function fetchDepartmentLeaderboard(): Promise<
  DepartmentLeaderboardRow[]
> {
  const res = await apiRequest<{ items: DepartmentLeaderboardRow[] }>(
    '/leaderboards/departments',
  )
  return res.items ?? []
}

export async function fetchIndividualLeaderboard(
  params: IndividualLeaderboardParams,
): Promise<IndividualLeaderboardRow[]> {
  const res = await apiRequest<{ items: BackendIndividualLeaderboardRow[] }>(
    '/leaderboards/individuals',
    {
      params: {
        filter: params.filter,
      },
    },
  )

  const mapped: IndividualLeaderboardRow[] = (res.items ?? []).map((row) => ({
    rank: row.rank,
    studentId: row.studentId,
    studentName: row.fullName,
    departmentName: row.departmentName,
    year: YEAR_LABELS[row.year] ?? row.year,
    points: row.points,
  }))

  return mapped.filter((row) => {
    if (
      params.search &&
      !row.studentName.toLowerCase().includes(params.search.toLowerCase())
    ) {
      return false
    }
    if (
      params.department &&
      !row.departmentName.toLowerCase().includes(params.department.toLowerCase())
    ) {
      return false
    }
    if (
      params.year &&
      !row.year.toLowerCase().includes(params.year.toLowerCase())
    ) {
      return false
    }
    return true
  })
}

export async function downloadIndividualLeaderboardCsv(
  filter: IndividualLeaderboardFilter,
): Promise<Blob> {
  return apiDownloadBlob('/leaderboards/individuals/export.csv', { filter })
}

export async function downloadDepartmentLeaderboardCsv(): Promise<Blob> {
  return apiDownloadBlob('/leaderboards/departments/export.csv')
}
