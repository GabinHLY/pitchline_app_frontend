import type { MatchEvent } from '~/types/event'

export const useEvents = () => {
  const { get, post, del } = useApi()

  const fetchEvents = (matchId?: string) =>
    get<MatchEvent[]>(matchId ? `/events?matchId=${matchId}` : '/events')

  const createEvent = (payload: Omit<MatchEvent, 'id'>) =>
    post<MatchEvent>('/events', payload)

  const deleteEvent = (eventId: string) => del<void>(`/events/${eventId}`)

  return { fetchEvents, createEvent, deleteEvent }
}
