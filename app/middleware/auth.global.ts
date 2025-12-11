// app/middleware/auth.global.ts
export default defineNuxtRouteMiddleware((to) => {
  const auth = useAuthStore()

  // Routes publiques (login / register) ou pages marquées auth:false
  if (to.path === '/login' || to.path === '/register' || to.meta.auth === false) {
    return
  }

  // Si pas connecté -> redirection login
  if (!auth.isAuthenticated) {
    return navigateTo('/login')
  }
})
