import { apiRequest } from '../../../lib/api-client'
import type { CreateSubAdminPayload, SubAdminAccount } from './types'

export const adminSubAdminKeys = {
  all: ['admin', 'sub-admins'] as const,
}

interface BackendAdminProfile {
  userId: string
  displayName: string
  email?: string
  role: 'super_admin' | 'admin' | 'results_manager' | 'schedule_manager'
  isActive: boolean
  createdAt: string
}

function mapSubAdmin(a: BackendAdminProfile): SubAdminAccount {
  return {
    subAdminId: a.userId,
    fullName: a.displayName,
    email: a.email ?? '',
    role: a.role,
    active: a.isActive,
    createdAt: a.createdAt,
  }
}

export async function fetchSubAdmins(): Promise<SubAdminAccount[]> {
  const res = await apiRequest<{ items: BackendAdminProfile[] }>('/admin/admins')
  return (res.items ?? [])
    .filter((a) => a.role !== 'super_admin' && a.role !== 'admin')
    .map(mapSubAdmin)
}

export async function createSubAdmin(
  payload: CreateSubAdminPayload,
): Promise<SubAdminAccount> {
  const existing = await fetchSubAdmins()
  if (existing.length >= 3) {
    throw new Error('Maximum of 3 sub-admin accounts allowed.')
  }
  const res = await apiRequest<BackendAdminProfile>('/admin/admins', {
    method: 'POST',
    body: {
      email: payload.email.trim(),
      displayName: payload.fullName.trim(),
      role: payload.role ?? 'results_manager',
    },
  })
  return mapSubAdmin(res)
}

export async function setSubAdminStatus(
  subAdminId: string,
  active: boolean,
): Promise<SubAdminAccount> {
  const res = await apiRequest<BackendAdminProfile>(
    `/admin/admins/${encodeURIComponent(subAdminId)}`,
    {
      method: 'PATCH',
      body: { isActive: active },
    },
  )
  return mapSubAdmin(res)
}

export async function deleteSubAdmin(subAdminId: string): Promise<void> {
  await apiRequest<BackendAdminProfile>(
    `/admin/admins/${encodeURIComponent(subAdminId)}`,
    {
      method: 'DELETE',
    },
  )
}
