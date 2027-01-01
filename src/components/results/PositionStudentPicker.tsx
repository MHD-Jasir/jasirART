import { useMemo, useState } from 'react'
import { Plus, Search, Trash2, UserPlus, Users } from 'lucide-react'
import { useAdminDepartments } from '../../features/admin/departments/queries'
import {
  useCreateGroupEntry,
  useCreateIndividualEntry,
} from '../../features/admin/events/queries'
import type { AdminEventEntry } from '../../features/admin/events/types'
import {
  useCreateStudent,
  useStudentLookup,
} from '../../features/admin/students/queries'
import {
  studentGenderValues,
  studentYearValues,
} from '../../features/admin/students/schemas'
import type {
  AdminStudent,
  StudentGender,
  StudentYear,
} from '../../features/admin/students/types'

interface PositionStudentPickerProps {
  eventId: string
  position: 1 | 2 | 3
  participationType: 'individual' | 'group'
  existingEntries: AdminEventEntry[]
  onEntryAssigned: (entryId: string, position: 1 | 2 | 3) => void
  onError: (message: string) => void
}

const YEAR_LABELS: Record<StudentYear, string> = {
  '1': 'UG I (Year 1)',
  '2': 'UG II (Year 2)',
  '3': 'UG III (Year 3)',
  PG1: 'PG I',
  PG2: 'PG II',
}

export function PositionStudentPicker({
  eventId,
  position,
  participationType,
  existingEntries,
  onEntryAssigned,
  onError,
}: PositionStudentPickerProps) {
  const departmentsQuery = useAdminDepartments()
  const createStudentMutation = useCreateStudent()
  const createIndividualEntry = useCreateIndividualEntry(eventId)
  const createGroupEntry = useCreateGroupEntry(eventId)

  const [departmentId, setDepartmentId] = useState('')
  const [year, setYear] = useState<StudentYear | ''>('')
  const [search, setSearch] = useState('')
  const [showCreateForm, setShowCreateForm] = useState(false)

  // New student inline form
  const [newFullName, setNewFullName] = useState('')
  const [newGender, setNewGender] = useState<StudentGender>('female')
  const [newCode, setNewCode] = useState('')

  // Group team builder state
  const [teamName, setTeamName] = useState('')
  const [teamMembers, setTeamMembers] = useState<AdminStudent[]>([])

  const activeDepartments = useMemo(
    () => (departmentsQuery.data ?? []).filter((d) => d.active),
    [departmentsQuery.data],
  )

  const lookupQuery = useStudentLookup(search, {
    departmentId: departmentId || undefined,
    year: year || undefined,
  })

  const assignIndividualStudent = async (student: AdminStudent) => {
    try {
      const existing = existingEntries.find((e) =>
        e.members.some((m) => m.studentId === student.studentId),
      )
      if (existing) {
        onEntryAssigned(existing.entryId, position)
      } else {
        const entry = await createIndividualEntry.mutateAsync({
          studentId: student.studentId,
        })
        onEntryAssigned(entry.entryId, position)
      }
      setSearch('')
      setShowCreateForm(false)
    } catch (err) {
      onError(
        err instanceof Error ? err.message : 'Unable to assign student to position.',
      )
    }
  }

  const addGroupMember = (student: AdminStudent) => {
    if (departmentId && student.departmentId !== departmentId) {
      onError('All team members must belong to the selected department.')
      return
    }
    if (teamMembers.some((m) => m.studentId === student.studentId)) {
      onError('This student is already in the team.')
      return
    }
    if (!departmentId) {
      setDepartmentId(student.departmentId)
    }
    setTeamMembers((prev) => [...prev, student])
    setSearch('')
    setShowCreateForm(false)
  }

  const handleCreateStudentAndUse = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!departmentId) {
      onError('Please select a department before creating a student.')
      return
    }
    if (!year) {
      onError('Please select a study year before creating a student.')
      return
    }
    if (newFullName.trim().length < 2) {
      onError('Enter the student full name (at least 2 characters).')
      return
    }

    try {
      const created = await createStudentMutation.mutateAsync({
        fullName: newFullName.trim(),
        departmentId,
        year,
        gender: newGender,
        studentCode: newCode.trim() || undefined,
      })

      setNewFullName('')
      setNewCode('')
      setShowCreateForm(false)

      if (participationType === 'individual') {
        await assignIndividualStudent(created)
      } else {
        addGroupMember(created)
      }
    } catch (err) {
      onError(
        err instanceof Error ? err.message : 'Unable to create student record.',
      )
    }
  }

  const handleConfirmGroupTeam = async () => {
    if (!departmentId) {
      onError('Select the team department.')
      return
    }
    if (teamMembers.length < 2) {
      onError('Add at least 2 team members for a group position.')
      return
    }
    try {
      const entry = await createGroupEntry.mutateAsync({
        departmentId,
        teamName: teamName.trim() || undefined,
        memberStudentIds: teamMembers.map((m) => m.studentId),
      })
      onEntryAssigned(entry.entryId, position)
      setTeamName('')
      setTeamMembers([])
      setSearch('')
    } catch (err) {
      onError(
        err instanceof Error ? err.message : 'Unable to add group team to position.',
      )
    }
  }

  const isBusy =
    createStudentMutation.isPending ||
    createIndividualEntry.isPending ||
    createGroupEntry.isPending

  return (
    <div className="space-y-3 rounded-xl border border-line bg-cream/45 p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-semibold uppercase tracking-wide text-ink-soft">
          {participationType === 'group'
            ? 'Search / Create Team Members'
            : 'Search / Create Student'}
        </p>
        <button
          type="button"
          onClick={() => setShowCreateForm((prev) => !prev)}
          className="inline-flex items-center gap-1 rounded-lg border border-line bg-paper px-2.5 py-1 text-xs font-semibold text-coral hover:bg-cream"
        >
          <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
          {showCreateForm ? 'Hide New Student Form' : 'Create New Student'}
        </button>
      </div>

      {/* Department + Year + Student Search */}
      <div className="grid gap-2.5 sm:grid-cols-3">
        <div>
          <label
            htmlFor={`pos-${position}-dept`}
            className="mb-1 block text-xs font-semibold text-ink-soft"
          >
            Department
          </label>
          <select
            id={`pos-${position}-dept`}
            value={departmentId}
            onChange={(e) => {
              setDepartmentId(e.target.value)
              if (participationType === 'group') {
                setTeamMembers([])
              }
            }}
            className="w-full rounded-xl border border-line bg-paper px-3 py-2 text-xs text-ink"
          >
            <option value="">All / Select department...</option>
            {activeDepartments.map((d) => (
              <option key={d.departmentId} value={d.departmentId}>
                {d.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor={`pos-${position}-year`}
            className="mb-1 block text-xs font-semibold text-ink-soft"
          >
            Study Year
          </label>
          <select
            id={`pos-${position}-year`}
            value={year}
            onChange={(e) => setYear(e.target.value as StudentYear | '')}
            className="w-full rounded-xl border border-line bg-paper px-3 py-2 text-xs text-ink"
          >
            <option value="">All / Select year...</option>
            {studentYearValues.map((y) => (
              <option key={y} value={y}>
                {YEAR_LABELS[y]}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor={`pos-${position}-search`}
            className="mb-1 block text-xs font-semibold text-ink-soft"
          >
            Search Student
          </label>
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-ink-soft"
              aria-hidden="true"
            />
            <input
              id={`pos-${position}-search`}
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Name or code..."
              className="w-full rounded-xl border border-line bg-paper py-2 pl-8 pr-3 text-xs text-ink"
            />
          </div>
        </div>
      </div>

      {/* Matching Existing Students */}
      {(search.trim().length > 0 || departmentId || year) &&
      lookupQuery.data &&
      lookupQuery.data.length > 0 ? (
        <ul className="max-h-44 divide-y divide-line overflow-y-auto rounded-xl border border-line bg-paper">
          {lookupQuery.data.map((stu) => (
            <li
              key={stu.studentId}
              className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-xs"
            >
              <div>
                <span className="font-semibold text-ink">{stu.fullName}</span>
                <span className="ml-2 text-ink-soft">
                  {stu.departmentName} · Year {stu.year}
                </span>
              </div>
              <button
                type="button"
                disabled={isBusy}
                onClick={() =>
                  participationType === 'individual'
                    ? void assignIndividualStudent(stu)
                    : addGroupMember(stu)
                }
                className="inline-flex items-center gap-1 rounded-lg bg-ink px-2.5 py-1 text-xs font-semibold text-cream hover:bg-ink/90 disabled:opacity-50"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                {participationType === 'individual'
                  ? 'Select Winner'
                  : 'Add Member'}
              </button>
            </li>
          ))}
        </ul>
      ) : (search.trim().length > 0 || departmentId || year) &&
        !lookupQuery.isLoading &&
        lookupQuery.data?.length === 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-paper px-3 py-2 text-xs text-ink-soft">
          <span>No matching student found.</span>
          <button
            type="button"
            onClick={() => {
              setNewFullName(search.trim())
              setShowCreateForm(true)
            }}
            className="font-semibold text-coral hover:underline"
          >
            + Create &ldquo;{search.trim() || 'new student'}&rdquo; now
          </button>
        </div>
      ) : null}

      {/* Inline Create Student Form */}
      {showCreateForm ? (
        <form
          onSubmit={(e) => void handleCreateStudentAndUse(e)}
          className="space-y-3 rounded-xl border border-coral/30 bg-paper p-3"
        >
          <p className="text-xs font-semibold text-ink">
            Create New Student &{' '}
            {participationType === 'individual'
              ? 'Assign to Position'
              : 'Add to Team'}
          </p>
          <div className="grid gap-2.5 sm:grid-cols-3">
            <div>
              <label
                htmlFor={`new-stu-name-${position}`}
                className="mb-1 block text-xs font-semibold text-ink-soft"
              >
                Full Name *
              </label>
              <input
                id={`new-stu-name-${position}`}
                type="text"
                value={newFullName}
                onChange={(e) => setNewFullName(e.target.value)}
                placeholder="Student full name"
                className="w-full rounded-lg border border-line bg-paper px-2.5 py-1.5 text-xs text-ink"
              />
            </div>
            <div>
              <label
                htmlFor={`new-stu-gender-${position}`}
                className="mb-1 block text-xs font-semibold text-ink-soft"
              >
                Gender *
              </label>
              <select
                id={`new-stu-gender-${position}`}
                value={newGender}
                onChange={(e) => setNewGender(e.target.value as StudentGender)}
                className="w-full rounded-lg border border-line bg-paper px-2.5 py-1.5 text-xs text-ink"
              >
                {studentGenderValues.map((g) => (
                  <option key={g} value={g}>
                    {g === 'female' ? 'Female' : g === 'male' ? 'Male' : 'Other'}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label
                htmlFor={`new-stu-code-${position}`}
                className="mb-1 block text-xs font-semibold text-ink-soft"
              >
                Code (Optional)
              </label>
              <input
                id={`new-stu-code-${position}`}
                type="text"
                value={newCode}
                onChange={(e) => setNewCode(e.target.value)}
                placeholder="e.g. ENG-101"
                className="w-full rounded-lg border border-line bg-paper px-2.5 py-1.5 text-xs text-ink"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowCreateForm(false)}
              className="rounded-lg border border-line bg-cream px-3 py-1.5 text-xs font-semibold text-ink"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isBusy}
              className="inline-flex items-center gap-1.5 rounded-lg bg-coral px-3 py-1.5 text-xs font-semibold text-cream hover:bg-coral/90 disabled:opacity-50"
            >
              <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
              {isBusy
                ? 'Saving...'
                : participationType === 'individual'
                  ? 'Create & Select Winner'
                  : 'Create & Add Member'}
            </button>
          </div>
        </form>
      ) : null}

      {/* Group Team Members Builder */}
      {participationType === 'group' ? (
        <div className="space-y-2.5 border-t border-line pt-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-semibold text-ink">
              Team Members Selected ({teamMembers.length})
            </p>
            <input
              type="text"
              value={teamName}
              onChange={(e) => setTeamName(e.target.value)}
              placeholder="Optional team name..."
              className="rounded-lg border border-line bg-paper px-2.5 py-1 text-xs text-ink"
            />
          </div>

          {teamMembers.length === 0 ? (
            <p className="text-xs text-ink-soft">
              Search or create at least 2 students above to form the winning team.
            </p>
          ) : (
            <ul className="flex flex-wrap gap-1.5">
              {teamMembers.map((m) => (
                <li
                  key={m.studentId}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-paper px-2.5 py-1 text-xs font-semibold text-ink"
                >
                  <span>
                    {m.fullName} (Yr {m.year})
                  </span>
                  <button
                    type="button"
                    aria-label={`Remove ${m.fullName}`}
                    onClick={() =>
                      setTeamMembers((prev) =>
                        prev.filter((x) => x.studentId !== m.studentId),
                      )
                    }
                    className="text-danger hover:text-danger/80"
                  >
                    <Trash2 className="h-3 w-3" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          )}

          <div className="flex justify-end">
            <button
              type="button"
              disabled={teamMembers.length < 2 || isBusy}
              onClick={() => void handleConfirmGroupTeam()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-ink px-3.5 py-2 text-xs font-semibold text-cream hover:bg-ink/90 disabled:opacity-50"
            >
              <Users className="h-3.5 w-3.5" aria-hidden="true" />
              Add Team to Position
            </button>
          </div>
        </div>
      ) : null}
    </div>
  )
}
