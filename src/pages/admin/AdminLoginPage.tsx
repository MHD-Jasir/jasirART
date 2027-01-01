import { useState } from 'react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Lock, LogIn } from 'lucide-react'
import { z } from 'zod'
import { BrandLogo } from '../../components/data-display/BrandLogo'
import { Card } from '../../components/data-display/Card'
import { brandingConfig } from '../../config/branding'
import { isSupabaseConfigured } from '../../config/env'
import {
  adminAuthKeys,
  claimPreviewAdminAccount,
  fetchAuthStatus,
  signInWithEmailPassword,
  signInWithPreviewPasscode,
} from '../../features/admin/auth/api'
import { useAdminAuth } from '../../features/admin/auth/useAdminAuth'

const loginSchema = z.object({
  email: z.string().trim(),
  displayName: z.string().trim(),
  password: z.string().min(1, 'Password / Passcode is required'),
})

type LoginValues = z.infer<typeof loginSchema>

export function AdminLoginPage() {
  const location = useLocation()
  const { isAuthenticated, isSessionLoading } = useAdminAuth()
  const [authError, setAuthError] = useState<string | null>(null)

  const authStatusQuery = useQuery({
    queryKey: adminAuthKeys.status,
    queryFn: fetchAuthStatus,
    enabled: !isSupabaseConfigured,
  })

  const fromPath =
    (location.state as { from?: string } | null)?.from ?? '/admin'

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', displayName: 'Festival Administrator', password: '' },
  })

  if (!isSessionLoading && isAuthenticated) {
    return <Navigate to={fromPath} replace />
  }

  const backendAuthMode = authStatusQuery.data?.authMode
  const isUnclaimedPreview = !isSupabaseConfigured && backendAuthMode === 'preview_unclaimed'
  const isPasscodePreview = !isSupabaseConfigured && backendAuthMode === 'preview_passcode'

  const onSubmit = async (values: LoginValues) => {
    setAuthError(null)
    try {
      if (isSupabaseConfigured) {
        if (!values.email || !values.email.includes('@')) {
          setAuthError('Enter a valid email address.')
          return
        }
        await signInWithEmailPassword(values.email, values.password)
      } else if (isUnclaimedPreview) {
        await claimPreviewAdminAccount(
          values.displayName || 'Festival Administrator',
          values.password,
        )
        window.dispatchEvent(new Event('gulrang-auth-change'))
      } else if (isPasscodePreview) {
        await signInWithPreviewPasscode(values.password)
        window.dispatchEvent(new Event('gulrang-auth-change'))
      } else {
        setAuthError(
          'Authentication backend is not reachable or Supabase Auth is not configured.',
        )
      }
    } catch (err) {
      setAuthError(
        err instanceof Error
          ? err.message
          : 'Sign-in failed. Please verify your credentials.',
      )
    }
  }

  return (
    <div className="festival-wash flex min-h-screen flex-col items-center justify-center px-4 py-10">
      <div className="w-full max-w-md space-y-6">
        <div className="flex flex-col items-center gap-3 text-center">
          <div className="flex items-center gap-3 rounded-2xl border border-line bg-paper px-4 py-2.5 shadow-xs">
            <BrandLogo
              src={brandingConfig.edition.logoPath}
              alt={brandingConfig.edition.logoAlt}
              fallbackLabel={brandingConfig.edition.name}
              className="h-10"
            />
            <span className="h-7 w-px bg-line" aria-hidden="true" />
            <BrandLogo
              src={brandingConfig.institution.logoPath}
              alt={brandingConfig.institution.logoAlt}
              fallbackLabel={brandingConfig.institution.shortName}
              className="h-9"
            />
          </div>
          <div>
            <h1 className="font-display text-2xl font-bold text-ink">
              {brandingConfig.edition.name} {brandingConfig.edition.year} · Admin
            </h1>
            <p className="text-sm text-ink-soft">
              {brandingConfig.institution.name} Festival Management
            </p>
          </div>
        </div>

        <Card className="space-y-5">
          <div className="flex items-center gap-2 border-b border-line pb-3">
            <Lock className="h-4 w-4 text-coral" aria-hidden="true" />
            <h2 className="font-display text-lg font-bold text-ink">
              {isUnclaimedPreview
                ? 'First-Run Administrator Setup'
                : 'Administrator Sign In'}
            </h2>
          </div>

          {authError ? (
            <div
              role="alert"
              className="rounded-xl border border-danger/25 bg-danger/10 p-3 text-sm text-danger"
            >
              {authError}
            </div>
          ) : null}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
            {isSupabaseConfigured ? (
              <div>
                <label
                  htmlFor="admin-email"
                  className="mb-1.5 block text-xs font-semibold text-ink-soft"
                >
                  Email Address
                </label>
                <input
                  id="admin-email"
                  type="email"
                  autoComplete="email"
                  {...register('email')}
                  className="w-full rounded-xl border border-line bg-paper px-3.5 py-2.5 text-sm text-ink focus:border-coral focus:outline-none"
                  placeholder="admin@mamocollege.org"
                />
                {errors.email ? (
                  <p className="mt-1 text-xs text-danger">{errors.email.message}</p>
                ) : null}
              </div>
            ) : isUnclaimedPreview ? (
              <div>
                <label
                  htmlFor="admin-display-name"
                  className="mb-1.5 block text-xs font-semibold text-ink-soft"
                >
                  Administrator Display Name
                </label>
                <input
                  id="admin-display-name"
                  type="text"
                  {...register('displayName')}
                  className="w-full rounded-xl border border-line bg-paper px-3.5 py-2.5 text-sm text-ink focus:border-coral focus:outline-none"
                />
              </div>
            ) : null}

            <div>
              <label
                htmlFor="admin-password"
                className="mb-1.5 block text-xs font-semibold text-ink-soft"
              >
                {isSupabaseConfigured ? 'Password' : 'Administrator Passcode'}
              </label>
              <input
                id="admin-password"
                type="password"
                autoComplete="current-password"
                {...register('password')}
                className="w-full rounded-xl border border-line bg-paper px-3.5 py-2.5 text-sm text-ink focus:border-coral focus:outline-none"
                placeholder={isUnclaimedPreview ? 'Minimum 8 characters' : ''}
              />
              {errors.password ? (
                <p className="mt-1 text-xs text-danger">
                  {errors.password.message}
                </p>
              ) : null}
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-ink px-4 py-2.5 text-sm font-semibold text-cream transition hover:bg-ink/90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <LogIn className="h-4 w-4" aria-hidden="true" />
              {isSubmitting
                ? 'Signing in...'
                : isUnclaimedPreview
                  ? 'Set Up & Sign In'
                  : 'Sign In'}
            </button>
          </form>
        </Card>

        <p className="text-center text-xs text-ink-soft">
          Authorized festival staff only.{' '}
          <Link to="/" className="font-semibold text-coral hover:underline">
            Return to public website
          </Link>
        </p>
      </div>
    </div>
  )
}
