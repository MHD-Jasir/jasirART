import { brandingConfig } from '../../../config/branding'
import { apiRequest } from '../../../lib/api-client'
import type { FestivalMeta } from './types'

export const homeKeys = {
  meta: ['meta'] as const,
}

interface BackendFestivalMeta {
  festivalName: string
  institutionName: string
  editionLabel: string
  storageMode?: 'supabase' | 'preview'
  authMode?: 'supabase' | 'preview_passcode' | 'preview_unclaimed'
}

export async function fetchFestivalMeta(): Promise<FestivalMeta> {
  const data = await apiRequest<BackendFestivalMeta>('/meta')
  const yearMatch = data.festivalName.match(/\b(20\d{2})\b/)
  const editionYear = yearMatch?.[1] ?? brandingConfig.edition.year
  const editionName =
    data.festivalName.replace(/\b20\d{2}\b/, '').trim() ||
    brandingConfig.edition.name

  return {
    editionId: brandingConfig.edition.id,
    editionName,
    editionYear,
    institutionName: data.institutionName || brandingConfig.institution.name,
    dates: brandingConfig.edition.dates,
    tagline: data.editionLabel || brandingConfig.edition.tagline,
    description: brandingConfig.edition.description,
  }
}
