export interface SharedReport {
  id: string
  matchId: string
  publicToken: string
  expiresAt?: string | null
  isRevoked: boolean
  createdAt: string
}
