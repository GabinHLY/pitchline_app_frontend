<script setup lang="ts">
definePageMeta({
  layout: 'auth',
  auth: false
})

const router = useRouter()
const { register } = useAuth()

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
    await register(form.fullName, form.email, form.password)
    router.push('/')
  } catch (err: any) {
    error.value = err?.data?.message ?? err?.message ?? 'Inscription impossible'
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <form class="stack" @submit.prevent="submit">
    <div>
      <h1 style="margin: 0 0 6px;">Créer un compte</h1>
      <p class="muted">Un accès suffit pour gérer votre équipe et vos matches.</p>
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
      <input v-model="form.password" class="input" type="password" autocomplete="new-password" required />
    </label>

    <div v-if="error" class="pill badge-danger">{{ error }}</div>

    <button class="btn" type="submit" :disabled="loading">
      {{ loading ? 'Création…' : "S'inscrire" }}
    </button>

    <p class="muted">Déjà inscrit ? <NuxtLink to="/login">Se connecter</NuxtLink></p>
  </form>
</template>
