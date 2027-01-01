import { useState } from 'react'
import { Power, ShieldCheck, Trash2, UserPlus } from 'lucide-react'
import { Badge } from '../../components/data-display/Badge'
import { Card } from '../../components/data-display/Card'
import { SectionHeading } from '../../components/data-display/SectionHeading'
import { ConfirmDialog } from '../../components/feedback/ConfirmDialog'
import { EmptyState } from '../../components/feedback/EmptyState'
import { ErrorState } from '../../components/feedback/ErrorState'
import { LoadingSkeleton } from '../../components/feedback/LoadingSkeleton'
import {
  useCreateSubAdmin,
  useDeleteSubAdmin,
  useSetSubAdminStatus,
  useSubAdmins,
} from '../../features/admin/subadmins/queries'
import type { SubAdminAccount } from '../../features/admin/subadmins/types'
import { formatDateTime } from '../../lib/utils'

export function AdminSubAdminsPage() {
  const subAdminsQuery = useSubAdmins()
  const createMutation = useCreateSubAdmin()
  const statusMutation = useSetSubAdminStatus()
  const deleteMutation = useDeleteSubAdmin()

  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [deleteTarget, setDeleteTarget] = useState<SubAdminAccount | null>(null)
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error'
    message: string
  } | null>(null)

  const subAdmins = subAdminsQuery.data ?? []

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    setFeedback(null)
    if (fullName.trim().length < 2) {
      setFeedback({ type: 'error', message: 'Enter a valid full name.' })
      return
    }
    if (!email.includes('@')) {
      setFeedback({ type: 'error', message: 'Enter a valid login email.' })
      return
    }

    try {
      await createMutation.mutateAsync({
        fullName: fullName.trim(),
        email: email.trim(),
        role: 'results_manager',
      })
      setFullName('')
      setEmail('')
      setFeedback({
        type: 'success',
        message: 'Sub-admin account invited. They can sign in at /admin/login once confirmed.',
      })
    } catch (err) {
      setFeedback({
        type: 'error',
        message:
          err instanceof Error
            ? err.message
            : 'Unable to create sub-admin account.',
      })
    }
  }

  const handleToggleStatus = async (sub: SubAdminAccount) => {
    setFeedback(null)
    try {
      await statusMutation.mutateAsync({
        subAdminId: sub.subAdminId,
        active: !sub.active,
      })
      setFeedback({
        type: 'success',
        message: `Sub-admin "${sub.fullName}" ${sub.active ? 'deactivated' : 'activated'}.`,
      })
    } catch (err) {
      setFeedback({
        type: 'error',
        message:
          err instanceof Error ? err.message : 'Unable to update status.',
      })
    }
  }

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return
    setFeedback(null)
    try {
      await deleteMutation.mutateAsync(deleteTarget.subAdminId)
      setFeedback({
        type: 'success',
        message: `Sub-admin "${deleteTarget.fullName}" removed.`,
      })
      setDeleteTarget(null)
    } catch (err) {
      setDeleteTarget(null)
      setFeedback({
        type: 'error',
        message:
          err instanceof Error ? err.message : 'Unable to remove sub-admin.',
      })
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <SectionHeading
        as="h1"
        eyebrow="Administration"
        title="Sub-Admin Management"
        subtitle="Create and manage up to 3 sub-admin accounts with access to Programs and Results only."
      />

      <div className="flex items-start gap-2.5 rounded-xl border border-mask/30 bg-mask/10 p-3.5 text-xs text-ink">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-mask" aria-hidden="true" />
        <p>
          Sub-admins sign in using the standard admin login page and can create,
          edit, and manage <strong>Programs and Results</strong>. Edition
          Settings, Departments, Penalties, and Sub-Admin Management remain
          restricted to the Main Admin.
        </p>
      </div>

      {feedback ? (
        <div
          role="status"
          className={
            feedback.type === 'success'
              ? 'rounded-xl border border-pine/30 bg-pine/10 p-3 text-sm text-pine'
              : 'rounded-xl border border-danger/25 bg-danger/10 p-3 text-sm text-danger'
          }
        >
          {feedback.message}
        </div>
      ) : null}

      <Card className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg font-bold text-ink">
            Create Sub-Admin Account
          </h2>
          <Badge variant="neutral">{subAdmins.length} / 3 used</Badge>
        </div>

        <form onSubmit={(e) => void handleCreate(e)} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="subadmin-name"
                className="mb-1 block text-xs font-semibold text-ink-soft"
              >
                Full Name *
              </label>
              <input
                id="subadmin-name"
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. Stage Coordinator"
                className="w-full rounded-xl border border-line bg-paper px-3.5 py-2 text-sm text-ink"
              />
            </div>
            <div>
              <label
                htmlFor="subadmin-email"
                className="mb-1 block text-xs font-semibold text-ink-soft"
              >
                Login Email *
              </label>
              <input
                id="subadmin-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="subadmin@mamocollege.org"
                className="w-full rounded-xl border border-line bg-paper px-3.5 py-2 text-sm text-ink"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={createMutation.isPending || subAdmins.length >= 3}
              className="inline-flex items-center gap-2 rounded-xl bg-ink px-4 py-2.5 text-sm font-semibold text-cream transition hover:bg-ink/90 disabled:opacity-50"
            >
              <UserPlus className="h-4 w-4" aria-hidden="true" />
              {createMutation.isPending ? 'Creating...' : 'Create Sub-Admin'}
            </button>
          </div>
        </form>
      </Card>

      <Card className="space-y-4">
        <h2 className="font-display text-lg font-bold text-ink">
          Sub-Admin Accounts
        </h2>

        {subAdminsQuery.isLoading ? (
          <LoadingSkeleton lines={4} label="Loading sub-admin accounts" />
        ) : subAdminsQuery.isError ? (
          <ErrorState
            error={subAdminsQuery.error}
            onRetry={() => void subAdminsQuery.refetch()}
          />
        ) : subAdmins.length === 0 ? (
          <EmptyState
            title="No sub-admin accounts created"
            description="Create up to 3 sub-admin accounts above to delegate Programs and Results management."
          />
        ) : (
          <div className="space-y-3">
            {subAdmins.map((sub) => (
              <div
                key={sub.subAdminId}
                className="flex flex-col gap-3 rounded-xl border border-line bg-cream/50 p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-display text-base font-bold text-ink">
                      {sub.fullName}
                    </span>
                    <Badge variant={sub.active ? 'pine' : 'neutral'}>
                      {sub.active ? 'Active' : 'Inactive'}
                    </Badge>
                    <Badge variant="mask">Programs & Results</Badge>
                  </div>
                  <p className="text-xs text-ink-soft">
                    {sub.email} · Created {formatDateTime(sub.createdAt)}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={statusMutation.isPending}
                    onClick={() => void handleToggleStatus(sub)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-paper px-3 py-1.5 text-xs font-semibold text-ink hover:bg-cream"
                  >
                    <Power className="h-3.5 w-3.5" aria-hidden="true" />
                    {sub.active ? 'Deactivate' : 'Activate'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(sub)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-danger/25 bg-paper px-3 py-1.5 text-xs font-semibold text-danger hover:bg-danger/10"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Remove
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Remove Sub-Admin Account"
        description={
          deleteTarget
            ? `Remove "${deleteTarget.fullName}" (${deleteTarget.email})? They will no longer be able to sign in.`
            : ''
        }
        confirmLabel="Remove Account"
        variant="danger"
        isPending={deleteMutation.isPending}
        onConfirm={() => void handleConfirmDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  )
}
