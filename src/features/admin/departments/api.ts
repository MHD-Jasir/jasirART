import { apiRequest } from '../../../lib/api-client'
import type { AdminDepartment, DepartmentPayload } from './types'

export const adminDepartmentKeys = {
  all: ['admin', 'departments'] as const,
}

interface BackendDepartment {
  id: string
  code: string
  name: string
  displayOrder: number
  isActive: boolean
}

function mapDepartment(d: BackendDepartment): AdminDepartment {
  return {
    departmentId: d.id,
    code: d.code,
    name: d.name,
    displayOrder: d.displayOrder,
    active: d.isActive,
  }
}

export async function fetchAdminDepartments(): Promise<AdminDepartment[]> {
  const res = await apiRequest<{ items: BackendDepartment[] }>(
    '/admin/departments',
  )
  return (res.items ?? []).map(mapDepartment)
}

export async function createAdminDepartment(
  payload: DepartmentPayload,
): Promise<AdminDepartment> {
  const res = await apiRequest<BackendDepartment>('/admin/departments', {
    method: 'POST',
    body: payload,
  })
  return mapDepartment(res)
}

export async function updateAdminDepartment(
  departmentId: string,
  payload: DepartmentPayload,
): Promise<AdminDepartment> {
  const res = await apiRequest<BackendDepartment>(
    `/admin/departments/${encodeURIComponent(departmentId)}`,
    {
      method: 'PATCH',
      body: payload,
    },
  )
  return mapDepartment(res)
}

export async function setAdminDepartmentStatus(
  departmentId: string,
  active: boolean,
): Promise<AdminDepartment> {
  const res = await apiRequest<BackendDepartment>(
    `/admin/departments/${encodeURIComponent(departmentId)}/status`,
    {
      method: 'PATCH',
      body: { isActive: active },
    },
  )
  return mapDepartment(res)
}
