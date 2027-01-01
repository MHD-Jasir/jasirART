import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  adminStudentKeys,
  createAdminStudent,
  deactivateAdminStudent,
  fetchAdminStudentDetail,
  fetchAdminStudents,
  lookupAdminStudents,
  updateAdminStudent,
} from './api'
import type {
  AdminStudentListParams,
  CreateStudentPayload,
  UpdateStudentPayload,
} from './types'

export function useAdminStudents(params: AdminStudentListParams = {}) {
  return useQuery({
    queryKey: adminStudentKeys.list(params),
    queryFn: () => fetchAdminStudents(params),
  })
}

export function useStudentLookup(
  search: string,
  filters?: { departmentId?: string; year?: string; gender?: string },
  enabled = true,
) {
  return useQuery({
    queryKey: adminStudentKeys.lookup(search, filters),
    queryFn: () => lookupAdminStudents(search, filters),
    enabled:
      enabled &&
      (search.trim().length >= 1 ||
        Boolean(filters?.departmentId && filters?.year)),
  })
}

export function useAdminStudentDetail(studentId: string) {
  return useQuery({
    queryKey: adminStudentKeys.detail(studentId),
    queryFn: () => fetchAdminStudentDetail(studentId),
    enabled: Boolean(studentId),
  })
}

export function useCreateStudent() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: CreateStudentPayload) => createAdminStudent(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: adminStudentKeys.all })
    },
  })
}

export function useUpdateStudent(studentId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: UpdateStudentPayload) =>
      updateAdminStudent(studentId, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: adminStudentKeys.all })
      void queryClient.invalidateQueries({
        queryKey: adminStudentKeys.detail(studentId),
      })
    },
  })
}

export function useDeactivateStudent() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (studentId: string) => deactivateAdminStudent(studentId),
    onSuccess: (_, studentId) => {
      void queryClient.invalidateQueries({ queryKey: adminStudentKeys.all })
      void queryClient.invalidateQueries({
        queryKey: adminStudentKeys.detail(studentId),
      })
    },
  })
}
