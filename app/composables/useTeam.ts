import type { Team, TeamPayload } from '~/types/team'

export const useTeam = () => {
	const { get, post } = useApi()

	const fetchTeams = () => get<Team[]>('/teams')
	const fetchTeam = (id: string) => get<Team>(`/teams/${id}`)
	const createTeam = (payload: TeamPayload) => post<Team>('/teams', payload)

	return { fetchTeams, fetchTeam, createTeam }
}
