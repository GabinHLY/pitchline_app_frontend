export type HomeAway = 'HOME' | 'AWAY'
export type MatchStatus = 'BROUILLON' | 'EN_ANALYSE' | 'ANALYSE_TERMINEE'
export type VideoStatus = 'NONE' | 'UPLOADED' | 'PROCESSING' | 'READY'

export interface Match {
	id: string
	teamId: string
	createdBy: string
	kickoffAt: string | null
	opponentName: string | null
	competition: string | null
	homeAway: HomeAway | null
	status: MatchStatus
	videoPath: string | null
	videoStatus: VideoStatus
	createdAt: string
}

export type MatchPayload = Partial<Omit<Match, 'id' | 'createdAt' | 'createdBy'>>
