export interface SubAdminAccount {
  subAdminId: string
  fullName: string
  email: string
  role: string
  active: boolean
  createdAt: string
}

export interface CreateSubAdminPayload {
  fullName: string
  email: string
  role?: 'results_manager' | 'schedule_manager'
}
