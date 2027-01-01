import { apiRequest } from '../../../lib/api-client'
import type {
  CreatePenaltyPayload,
  DepartmentPenalty,
  ReversePenaltyPayload,
} from './types'

export const adminPenaltyKeys = {
  all: ['admin', 'penalties'] as const,
}

interface BackendPenalty {
  id: string
  departmentId: string
  departmentName?: string
  points: number
  remarks: string
  createdBy: string
  createdAt: string
  reversesPenaltyId: string | null
  correctionReason: string | null
  isReversed?: boolean
}

function mapPenalty(p: BackendPenalty, deptName?: string): DepartmentPenalty {
  return {
    penaltyId: p.id,
    departmentId: p.departmentId,
    departmentName: p.departmentName ?? deptName ?? '',
    deductionAmount: p.points,
    remarks: p.remarks,
    adminName: p.createdBy,
    createdAt: p.createdAt,
    reversed: Boolean(p.isReversed || p.reversesPenaltyId),
    reversalReason: p.correctionReason ?? undefined,
  }
}

export async function fetchAdminPenalties(): Promise<DepartmentPenalty[]> {
  const deptRes = await apiRequest<{
    items: Array<{ id: string; name: string }>
  }>('/admin/departments')
  const depts = deptRes.items ?? []
  const lists = await Promise.all(
    depts.map(async (d) => {
      const res = await apiRequest<{ items: BackendPenalty[] }>(
        `/admin/departments/${encodeURIComponent(d.id)}/penalties`,
      )
      return (res.items ?? []).map((p) => mapPenalty(p, d.name))
    }),
  )
  return lists
    .flat()
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}

export async function createAdminPenalty(
  payload: CreatePenaltyPayload,
): Promise<DepartmentPenalty> {
  const res = await apiRequest<BackendPenalty>(
    `/admin/departments/${encodeURIComponent(payload.departmentId)}/penalties`,
    {
      method: 'POST',
      body: {
        points: payload.deductionAmount,
        remarks: payload.remarks,
      },
    },
  )
  return mapPenalty(res)
}

export async function updateAdminPenalty(
  _penaltyId: string,
  _payload: CreatePenaltyPayload,
): Promise<DepartmentPenalty> {
  throw new Error(
    'Penalties are append-only in the ledger. Reverse and re-enter to correct.',
  )
}

export async function reverseAdminPenalty(
  penaltyId: string,
  payload: ReversePenaltyPayload,
): Promise<DepartmentPenalty> {
  const res = await apiRequest<BackendPenalty>(
    `/admin/penalties/${encodeURIComponent(penaltyId)}/reverse`,
    {
      method: 'POST',
      body: { correctionReason: payload.reason },
    },
  )
  return mapPenalty(res)
}
