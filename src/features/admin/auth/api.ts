import { isSupabaseConfigured } from '../../../config/env'
import { apiRequest, setPreviewToken } from '../../../lib/api-client'
import { getSupabaseClient } from '../../../lib/supabase'
import type { AdminMe, AdminPermission } from './types'

export const adminAuthKeys = {
  me: ['admin', 'me'] as const,
  status: ['admin', 'authStatus'] as const,
}

interface BackendAdminProfile {
  userId: string
  displayName: string
  email?: string
  role: 'super_admin' | 'admin' | 'results_manager' | 'schedule_manager'
  isActive: boolean
}

export interface AuthStatusResponse {
  authMode: 'supabase' | 'preview_passcode' | 'preview_unclaimed'
  claimed: boolean
}

function permissionsForRole(role: BackendAdminProfile['role']): AdminPermission[] {
  switch (role) {
    case 'super_admin':
    case 'admin':
      return [
        'dashboard:read',
        'students:read',
        'students:write',
        'departments:read',
        'departments:write',
        'events:read',
        'events:write',
        'entries:read',
        'entries:write',
        'results:read',
        'results:write',
        'penalties:read',
        'penalties:write',
        'schedule:read',
        'schedule:write',
        'announcements:read',
        'announcements:write',
        'templates:read',
        'templates:write',
        'imports:read',
        'imports:write',
        'subadmins:read',
        'subadmins:write',
      ]
    case 'results_manager':
      return [
        'dashboard:read',
        'students:read',
        'students:write',
        'departments:read',
        'events:read',
        'events:write',
        'entries:read',
        'entries:write',
        'results:read',
        'results:write',
        'templates:read',
        'templates:write',
        'imports:read',
        'imports:write',
      ]
    case 'schedule_manager':
      return [
        'dashboard:read',
        'departments:read',
        'events:read',
        'schedule:read',
        'schedule:write',
        'announcements:read',
        'announcements:write',
      ]
    default:
      return []
  }
}

export async function fetchAuthStatus(): Promise<AuthStatusResponse> {
  return apiRequest<AuthStatusResponse>('/auth/status')
}

export async function fetchAdminMe(): Promise<AdminMe> {
  const profile = await apiRequest<BackendAdminProfile>('/admin/me')
  return {
    userId: profile.userId,
    email: profile.email ?? '',
    fullName: profile.displayName,
    role: profile.role,
    active: profile.isActive,
    permissions: permissionsForRole(profile.role),
  }
}

export async function signInWithEmailPassword(
  email: string,
  password: string,
): Promise<void> {
  const supabase = getSupabaseClient()
  if (!supabase || !isSupabaseConfigured) {
    throw new Error(
      'Supabase Auth is not configured (VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY missing).',
    )
  }

  const { error } = await supabase.auth.signInWithPassword({
    email,
    password,
  })

  if (error) {
    throw new Error(error.message)
  }
}

export async function signInWithPreviewPasscode(passcode: string): Promise<void> {
  const res = await apiRequest<{ token: string; profile: BackendAdminProfile }>(
    '/auth/preview/login',
    {
      method: 'POST',
      body: { passcode },
    },
  )
  setPreviewToken(res.token)
}

export async function claimPreviewAdminAccount(
  displayName: string,
  passcode: string,
): Promise<void> {
  const res = await apiRequest<{ token: string; profile: BackendAdminProfile }>(
    '/auth/preview/claim',
    {
      method: 'POST',
      body: { displayName, passcode },
    },
  )
  setPreviewToken(res.token)
}

export async function signOutAdmin(): Promise<void> {
  setPreviewToken(null)
  const supabase = getSupabaseClient()
  if (!supabase) return
  const { error } = await supabase.auth.signOut()
  if (error) {
    throw new Error(error.message)
  }
}
