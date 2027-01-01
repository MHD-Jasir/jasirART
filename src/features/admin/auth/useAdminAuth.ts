import { useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { isApiConfigured, isSupabaseConfigured } from '../../../config/env'
import { ApiError, getPreviewToken, setPreviewToken } from '../../../lib/api-client'
import { getSupabaseClient } from '../../../lib/supabase'
import { adminAuthKeys, fetchAdminMe, signOutAdmin } from './api'
import type { AdminPermission } from './types'

export function useAdminAuth() {
  const queryClient = useQueryClient()
  const [session, setSession] = useState<Session | null>(null)
  const [previewToken, setPreviewTokenState] = useState<string | null>(() =>
    getPreviewToken(),
  )
  const [isSessionLoading, setIsSessionLoading] = useState<boolean>(
    isSupabaseConfigured,
  )

  useEffect(() => {
    const syncToken = () => {
      setPreviewTokenState(getPreviewToken())
    }
    window.addEventListener('storage', syncToken)
    window.addEventListener('gulrang-auth-change', syncToken)
    return () => {
      window.removeEventListener('storage', syncToken)
      window.removeEventListener('gulrang-auth-change', syncToken)
    }
  }, [])

  useEffect(() => {
    const supabase = getSupabaseClient()
    if (!supabase) {
      setSession(null)
      setIsSessionLoading(false)
      return
    }

    let mounted = true
    void supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return
      setSession(data.session ?? null)
      setIsSessionLoading(false)
    })

    const { data: subscription } = supabase.auth.onAuthStateChange(
      (event, nextSession) => {
        setSession(nextSession ?? null)
        setIsSessionLoading(false)
        if (event === 'SIGNED_OUT' || event === 'USER_UPDATED') {
          queryClient.removeQueries({ queryKey: ['admin'] })
        }
      },
    )

    return () => {
      mounted = false
      subscription.subscription.unsubscribe()
    }
  }, [queryClient])

  const hasToken = Boolean(session || previewToken)

  const meQuery = useQuery({
    queryKey: adminAuthKeys.me,
    queryFn: fetchAdminMe,
    enabled: hasToken && isApiConfigured,
    retry: false,
  })

  // Clear expired or invalid preview token if /admin/me returns 401
  useEffect(() => {
    if (
      meQuery.error instanceof ApiError &&
      meQuery.error.kind === 'unauthorized'
    ) {
      setPreviewToken(null)
      setPreviewTokenState(null)
    }
  }, [meQuery.error])

  const logout = async () => {
    await signOutAdmin()
    setPreviewTokenState(null)
    queryClient.removeQueries({ queryKey: ['admin'] })
  }

  const effectiveMe = meQuery.data

  const isMainAdmin = Boolean(
    effectiveMe &&
      (effectiveMe.role.toLowerCase() === 'admin' ||
        effectiveMe.role.toLowerCase() === 'super_admin'),
  )

  const hasPermission = (permission: AdminPermission): boolean => {
    const me = effectiveMe
    if (!me || !me.active) return false
    if (
      me.role.toLowerCase() === 'super_admin' ||
      me.role.toLowerCase() === 'admin'
    ) {
      if (me.permissions.length === 0) return true
    }
    return me.permissions.includes(permission)
  }

  return {
    session,
    isDevPreview: false,
    isSessionLoading,
    isAuthenticated: hasToken,
    me: effectiveMe,
    isMainAdmin,
    isMeLoading: meQuery.isLoading,
    meError: meQuery.error,
    refetchMe: meQuery.refetch,
    hasPermission,
    logout,
  }
}
