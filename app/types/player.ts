export interface Player {
	id: string
	teamId: string
	firstName: string
	lastName: string
	shirtNumber?: number | null
	position?: string | null
	isActive: boolean
	createdAt: string
}

export type PlayerPayload = {
	teamId: string
	firstName: string
	lastName: string
	shirtNumber?: number | null
	position?: string | null
	isActive?: boolean
}
