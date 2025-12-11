<script setup lang="ts">
definePageMeta({
  layout: 'auth',
  auth: false
})

const router = useRouter()
const { login } = useAuth()

const form = reactive({
  fullName: '',
  email: '',
  password: ''
})

const loading = ref(false)
const error = ref<string | null>(null)

const submit = async () => {
  error.value = null
  loading.value = true
  try {
    await login(form.fullName, form.email, form.password)
    router.push('/')
  } catch (err: any) {
    error.value = err?.data?.message ?? err?.message ?? 'Impossible de se connecter'
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <form class="stack" @submit.prevent="submit">
    <div>
      <h1 style="margin: 0 0 6px;">Connexion</h1>
      <p class="muted">Reprenez votre tagging là où vous l'avez laissé.</p>
    </div>

    <label>
      Nom complet
      <input v-model="form.fullName" class="input" type="text" autocomplete="name" required />
    </label>

    <label>
      Email
      <input v-model="form.email" class="input" type="email" autocomplete="email" required />
    </label>

    <label>
      Mot de passe
      <input v-model="form.password" class="input" type="password" autocomplete="current-password" required />
    </label>

    <div v-if="error" class="pill badge-danger">{{ error }}</div>

    <button class="btn" type="submit" :disabled="loading">
      {{ loading ? 'Connexion…' : 'Se connecter' }}
    </button>

    <p class="muted">Pas de compte ? <NuxtLink to="/register">Créer un compte</NuxtLink></p>
  </form>
</template>
