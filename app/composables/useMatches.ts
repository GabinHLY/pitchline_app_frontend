import type { Match } from '~/types/match'

export const useMatches = () => {
  const { get, post, del } = useApi()

  const fetchMatches = () => get<Match[]>("/matches")
  const fetchMatch = (id: string) => get<Match>(`/matches/${id}`)
  const createMatch = (payload: Partial<Match>) => post<Match>("/matches", payload)
  const deleteMatch = (id: string) => del<void>(`/matches/${id}`)
  const uploadMatchVideo = (file: File) => {
    const formData = new FormData()
    formData.append('file', file)
    return post<{ path: string; originalName: string; size: number; mimetype: string }>('/matches/upload', formData)
  }

  return { fetchMatches, fetchMatch, createMatch, uploadMatchVideo, deleteMatch }
}
