import type { ReactNode } from 'react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import { ShieldAlert } from 'lucide-react'
import { isApiConfigured } from '../../config/env'
import type { AdminPermission } from '../../features/admin/auth/types'
import { useAdminAuth } from '../../features/admin/auth/useAdminAuth'
import { Card } from '../data-display/Card'
import { ErrorState } from '../feedback/ErrorState'
import { LoadingSkeleton } from '../feedback/LoadingSkeleton'

interface ProtectedRouteProps {
  children: ReactNode
  requiredPermission?: AdminPermission
  mainAdminOnly?: boolean
}

export function ProtectedRoute({
  children,
  requiredPermission,
  mainAdminOnly = false,
}: ProtectedRouteProps) {
  const location = useLocation()
  const {
    isSessionLoading,
    isAuthenticated,
    me,
    isMainAdmin,
    isMeLoading,
    meError,
    refetchMe,
    hasPermission,
    logout,
  } = useAdminAuth()

  if (isSessionLoading || (isAuthenticated && isApiConfigured && isMeLoading)) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12">
        <LoadingSkeleton lines={5} label="Verifying administrator session" />
      </div>
    )
  }

  if (!isAuthenticated) {
    return (
      <Navigate
        to="/admin/login"
        replace
        state={{ from: location.pathname + location.search }}
      />
    )
  }

  if (!isApiConfigured) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16">
        <Card className="space-y-4">
          <h1 className="font-display text-2xl font-bold text-ink">
            Backend API Not Configured
          </h1>
          <p className="text-sm text-ink-soft">
            You are signed in, but <code>VITE_API_BASE_URL</code> is not
            configured. The frontend cannot verify <code>GET /admin/me</code>{' '}
            until the backend API is connected.
          </p>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => void logout()}
              className="rounded-xl border border-line bg-cream px-4 py-2 text-sm font-semibold text-ink"
            >
              Sign out
            </button>
            <Link
              to="/"
              className="rounded-xl bg-ink px-4 py-2 text-sm font-semibold text-cream"
            >
              Public Portal
            </Link>
          </div>
        </Card>
      </div>
    )
  }

  if (meError) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16">
        <ErrorState
          error={meError}
          title="Unable to verify administrator profile"
          onRetry={() => void refetchMe()}
        />
      </div>
    )
  }

  if (!me || !me.active) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16">
        <Card className="space-y-4 border-danger/25">
          <div className="flex items-center gap-2 text-danger">
            <ShieldAlert className="h-5 w-5" aria-hidden="true" />
            <h1 className="font-display text-xl font-bold">
              Account Disabled or Inactive
            </h1>
          </div>
          <p className="text-sm text-ink-soft">
            Your administrator account is currently inactive. Contact the
            festival coordinator for access.
          </p>
          <button
            type="button"
            onClick={() => void logout()}
            className="rounded-xl bg-ink px-4 py-2 text-sm font-semibold text-cream"
          >
            Sign out
          </button>
        </Card>
      </div>
    )
  }

  if (
    (mainAdminOnly && !isMainAdmin) ||
    (requiredPermission && !hasPermission(requiredPermission))
  ) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16">
        <Card className="space-y-4 border-danger/25">
          <div className="flex items-center gap-2 text-danger">
            <ShieldAlert className="h-5 w-5" aria-hidden="true" />
            <h1 className="font-display text-xl font-bold">Access Denied</h1>
          </div>
          <p className="text-sm text-ink-soft">
            Your role ({me.role}) does not have permission to view this page.
          </p>
          <Link
            to="/admin"
            className="inline-block rounded-xl bg-ink px-4 py-2 text-sm font-semibold text-cream"
          >
            Return to Dashboard
          </Link>
        </Card>
      </div>
    )
  }

  return <>{children}</>
}
