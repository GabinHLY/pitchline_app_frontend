import type { Player, PlayerPayload } from '~/types/player'

export const usePlayers = () => {
	const { get, post } = useApi()

	const fetchPlayers = () => get<Player[]>('/players')
	const createPlayer = (payload: PlayerPayload) => post<Player>('/players', payload)

	return { fetchPlayers, createPlayer }
}
