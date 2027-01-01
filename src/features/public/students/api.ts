import { apiRequest } from '../../../lib/api-client'
import type { PublicStudentProfile } from './types'

export const studentKeys = {
  detail: (studentId: string) => ['student', studentId] as const,
}

interface BackendStudentProfile {
  id: string
  fullName: string
  department: {
    id: string
    name: string
    code: string
  }
  year: string
  achievements: Array<{
    eventId: string
    eventName: string
    participationType: 'individual' | 'group'
    stageType: 'onstage' | 'offstage'
    position: 1 | 2 | 3
    individualPoints: number
    entryLabel: string | null
    departmentName: string
    members: string[]
    publishedAt: string | null
  }>
  totalIndividualPoints: number
}

const YEAR_LABELS: Record<string, string> = {
  year_1: 'UG I',
  year_2: 'UG II',
  year_3: 'UG III',
  pg_1: 'PG I',
  pg_2: 'PG II',
}

export async function fetchPublicStudentProfile(
  studentId: string,
): Promise<PublicStudentProfile> {
  const data = await apiRequest<BackendStudentProfile>(
    `/students/${encodeURIComponent(studentId)}`,
  )

  return {
    studentId: data.id,
    name: data.fullName,
    departmentName: data.department.name,
    year: YEAR_LABELS[data.year] ?? data.year,
    totalPoints: data.totalIndividualPoints,
    achievements: (data.achievements ?? []).map((a) => ({
      eventId: a.eventId,
      eventName: a.eventName,
      classification: a.participationType,
      stageType: a.stageType,
      category: a.stageType === 'onstage' ? 'On-Stage' : 'Off-Stage',
      position: a.position,
      pointsEarned: a.individualPoints,
      departmentLabel: a.departmentName,
      groupMembers: a.members.map((name, i) => ({
        studentId: `${a.eventId}-${i}`,
        name,
      })),
    })),
  }
}
