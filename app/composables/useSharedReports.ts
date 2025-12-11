import type { SharedReport } from '~/types/report'

export const useSharedReports = () => {
  const { get, post, del } = useApi()

  const listSharedReports = () => get<SharedReport[]>('/shared-reports')
  const createSharedReport = (payload: { matchId: string; expiresAt?: string | null; isRevoked?: boolean }) =>
    post<SharedReport>('/shared-reports', payload)
  const deleteSharedReport = (id: string) => del<void>(`/shared-reports/${id}`)

  return { listSharedReports, createSharedReport, deleteSharedReport }
}
