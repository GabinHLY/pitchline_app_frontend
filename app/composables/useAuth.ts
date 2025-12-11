import { useAuthStore } from '~/stores/auth'

type AuthResponse = {
	user: { id: string; email: string; fullName: string }
	token: string
}

export const useAuth = () => {
	const auth = useAuthStore()
	const { post } = useApi()

	const tokenCookie = useCookie<string | null>('auth_token', { sameSite: 'lax' })
	const userCookie = useCookie<AuthResponse['user'] | null>('auth_user', { sameSite: 'lax' })

	if (!auth.token && tokenCookie.value && userCookie.value) {
		auth.setAuth(userCookie.value, tokenCookie.value)
	}

	const login = async (fullName: string, email: string, password: string) => {
		const { user, token } = await post<AuthResponse>('/auth/login', { fullName, email, password })
		auth.setAuth(user, token)
		tokenCookie.value = token
		userCookie.value = user
	}

	const register = async (fullName: string, email: string, password: string) => {
		const { user, token } = await post<AuthResponse>('/auth/register', { fullName, email, password })
		auth.setAuth(user, token)
		tokenCookie.value = token
		userCookie.value = user
	}

	const logout = () => {
		auth.clearAuth()
		tokenCookie.value = null
		userCookie.value = null
	}

	return {
		user: computed(() => auth.user),
		token: computed(() => auth.token),
		isAuthenticated: computed(() => auth.isAuthenticated),
		login,
		register,
		logout
	}
}
