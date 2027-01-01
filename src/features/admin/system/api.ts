import { brandingConfig } from '../../../config/branding'
import { apiRequest } from '../../../lib/api-client'
import type { EditionSettingsState } from '../dev-store'
import type { PaginatedResponse } from '../students/types'
import type { AuditLogItem, AuditLogParams } from './types'

export const adminSystemKeys = {
  auditLogs: (params: AuditLogParams) =>
    ['admin', 'audit-logs', params] as const,
  settings: ['admin', 'settings'] as const,
}

interface BackendAuditLog {
  id: string
  actorUserId: string | null
  actorName?: string | null
  action: string
  entityType: string
  entityId: string | null
  reason: string | null
  createdAt: string
}

export async function fetchAdminAuditLogs(
  params: AuditLogParams = {},
): Promise<PaginatedResponse<AuditLogItem>> {
  const res = await apiRequest<{ items: BackendAuditLog[] }>(
    '/admin/audit-logs',
    {
      params: {
        entityType: params.action,
        limit: params.pageSize ?? 50,
      },
    },
  )
  const items: AuditLogItem[] = (res.items ?? []).map((l) => ({
    logId: l.id,
    actorEmail: l.actorName ?? l.actorUserId ?? 'System',
    actorRole: 'admin',
    action: l.action,
    entityType: l.entityType,
    entityId: l.entityId ?? undefined,
    summary: l.reason ?? `${l.action} on ${l.entityType}`,
    createdAt: l.createdAt,
  }))
  return {
    items,
    total: items.length,
    page: params.page ?? 1,
    pageSize: params.pageSize ?? 50,
    totalPages: 1,
  }
}

export async function fetchAdminSystemSettings(): Promise<EditionSettingsState> {
  const meta = await apiRequest<{
    festivalName: string
    institutionName: string
    editionLabel: string
    scoringRules: {
      individual: Record<1 | 2 | 3, { studentPoints: number; departmentPoints: number }>
      group: Record<1 | 2 | 3, { memberPoints: number; departmentPoints: number }>
    }
  }>('/meta')

  const yearMatch = meta.festivalName.match(/\b(20\d{2})\b/)
  const editionYear = yearMatch?.[1] ?? brandingConfig.edition.year
  const editionName =
    meta.festivalName.replace(/\b20\d{2}\b/, '').trim() ||
    brandingConfig.edition.name
  return {
    editionId: brandingConfig.edition.id,
    editionName,
    editionYear,
    institutionName: meta.institutionName,
    startDate: '',
    endDate: '',
    editionStatus: 'Active',
    publicResultsEnabled: true,
    realtimeEnabled: true,
    scoringRules: {
      individualFirst: meta.scoringRules.individual[1].studentPoints,
      individualSecond: meta.scoringRules.individual[2].studentPoints,
      individualThird: meta.scoringRules.individual[3].studentPoints,
      groupMemberFirst: meta.scoringRules.group[1].memberPoints,
      groupMemberSecond: meta.scoringRules.group[2].memberPoints,
      groupMemberThird: meta.scoringRules.group[3].memberPoints,
      groupTeamFirst: meta.scoringRules.group[1].departmentPoints,
      groupTeamSecond: meta.scoringRules.group[2].departmentPoints,
      groupTeamThird: meta.scoringRules.group[3].departmentPoints,
    },
  }
}

export async function updateAdminEditionSettings(
  _payload: Partial<EditionSettingsState>,
): Promise<EditionSettingsState> {
  throw new Error(
    'Festival edition metadata and scoring rules are managed by the backend configuration.',
  )
}
