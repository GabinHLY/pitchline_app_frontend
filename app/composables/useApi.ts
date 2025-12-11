import { useAuthStore } from '~/stores/auth'

export const useApi = () => {
  const config = useRuntimeConfig()
  const baseUrl = config.public.apiBase
  const auth = useAuthStore()

  const withAuthHeader = () => (
    auth.token
      ? { Authorization: `Bearer ${auth.token}` }
      : {}
  )

  const get = async <T>(url: string) => {
    const { data, error } = await useFetch<T>(`${baseUrl}${url}`, {
      credentials: 'include',
      headers: withAuthHeader()
    })
    if (error.value) throw error.value
    return data.value as T
  }

  const post = async <T>(url: string, body: any) => {
    const { data, error } = await useFetch<T>(`${baseUrl}${url}`, {
      method: 'POST',
      body,
      credentials: 'include',
      headers: withAuthHeader()
    })
    if (error.value) throw error.value
    return data.value as T
  }

  const del = async <T>(url: string) => {
    const { data, error } = await useFetch<T>(`${baseUrl}${url}`, {
      method: 'DELETE',
      credentials: 'include',
      headers: withAuthHeader()
    })
    if (error.value) throw error.value
    return data.value as T
  }

  // put, del...

  return { get, post, del }
}
