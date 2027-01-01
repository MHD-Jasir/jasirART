import { apiRequest } from '../../../lib/api-client'
import type {
  ImportCommitResult,
  ImportHistoryItem,
  ImportKind,
  ImportValidationReport,
} from './types'

export const adminImportKeys = {
  history: ['admin', 'imports', 'history'] as const,
}

interface BackendImportJob {
  id: string
  importType: string
  status: string
  totalRows: number
  createdCount: number
  updatedCount: number
  skippedCount: number
  createdBy: string
  createdAt: string
}

export async function fetchImportHistory(): Promise<ImportHistoryItem[]> {
  const res = await apiRequest<{ items: BackendImportJob[] }>(
    '/admin/import-jobs',
  )
  return (res.items ?? []).map((j) => ({
    importId: j.id,
    kind: j.importType === 'schedule' ? 'schedule' : 'events',
    fileName: `${j.importType}-import.json`,
    status: j.status,
    importedBy: j.createdBy,
    createdAt: j.createdAt,
    createdCount: j.createdCount,
    updatedCount: j.updatedCount,
    skippedCount: j.skippedCount,
  }))
}

export async function validateJsonImport(
  file: File,
  kind: ImportKind = 'events',
): Promise<ImportValidationReport> {
  const text = await file.text()
  const parsed = JSON.parse(text) as unknown
  const path =
    kind === 'schedule'
      ? '/admin/schedule/import/validate'
      : '/admin/events/import/validate'
  const body =
    kind === 'schedule'
      ? { schedule: Array.isArray(parsed) ? parsed : (parsed as { schedule?: unknown[] }).schedule ?? [] }
      : { events: Array.isArray(parsed) ? parsed : (parsed as { events?: unknown[] }).events ?? [] }

  return apiRequest<ImportValidationReport>(path, {
    method: 'POST',
    body,
  })
}

export async function confirmJsonImport(
  validationId: string,
): Promise<ImportCommitResult> {
  return apiRequest<ImportCommitResult>('/admin/events/import', {
    method: 'POST',
    body: { validationId },
  })
}
