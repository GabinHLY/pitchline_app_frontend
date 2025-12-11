export interface Team {
	id: string
	coachId: string
	name: string
	category: string | null
	clubName: string | null
	createdAt: string
}

export type TeamPayload = Partial<Omit<Team, 'id' | 'coachId' | 'createdAt'>> & {
	name: string
}
