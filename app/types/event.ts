export type TeamSide = 'US' | 'OPPONENT'

export interface MatchEvent {
  id: string
  matchId: string
  eventTypeId: number
  pitchZoneId?: number | null
  timestampSec: number
  teamSide: TeamSide
  playerId?: string | null
  comment?: string | null
  createdAt?: string
}

export interface EventTypeOption {
  id: number
  code: string
  label: string
  category?: 'OFFENSE' | 'DEFENSE' | 'TRANSITION' | null
  isActive: boolean
}

export interface PitchZoneOption {
  id: number
  code: string
  label: string
  xIndex: number
  yIndex: number
}
