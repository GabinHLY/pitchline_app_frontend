<script setup lang="ts">
import MatchMetaForm from '~/components/matches/MatchMetaForm.vue'
import type { Match } from '~/types/match'

definePageMeta({
  layout: 'default'
})

const { fetchMatches, deleteMatch } = useMatches()
const { fetchEvents } = useEvents()

const matches = ref<Match[]>([])
const loading = ref(true)
const error = ref<string | null>(null)
const eventsCount = ref(0)
const deletingId = ref('')

const analyzedCount = computed(() => matches.value.filter((m) => m.status === 'ANALYSE_TERMINEE').length)
const draftCount = computed(() => matches.value.filter((m) => m.status === 'BROUILLON').length)
const inProgressCount = computed(() => matches.value.filter((m) => m.status === 'EN_ANALYSE').length)

const recentMatches = computed(() => {
  return [...matches.value]
    .sort((a, b) => new Date(b.kickoffAt || b.createdAt).getTime() - new Date(a.kickoffAt || a.createdAt).getTime())
    .slice(0, 4)
})

const dateLabel = (match: Match) => {
  if (!match.kickoffAt) return 'Date à confirmer'
  const date = new Date(match.kickoffAt)
  return date.toLocaleDateString(undefined, { day: '2-digit', month: 'short', year: 'numeric' })
}

const load = async () => {
  loading.value = true
  error.value = null
  try {
    matches.value = await fetchMatches()
    const targets = matches.value.slice(0, 4)
    const eventLists = await Promise.all(
      targets.map(async (m) => {
        try {
          return await fetchEvents(m.id)
        } catch (err) {
          console.warn('Events load failed', err)
          return []
        }
      })
    )
    eventsCount.value = eventLists.reduce((acc, list) => acc + list.length, 0)
  } catch (err: any) {
    error.value = err?.message ?? 'Impossible de charger le tableau de bord'
  } finally {
    loading.value = false
  }
}

onMounted(load)

const handleCreated = (match: Match) => {
  matches.value = [match, ...matches.value]
}

const handleDelete = async (id: string) => {
  if (!confirm('Supprimer ce match ?')) return
  deletingId.value = id
  error.value = null
  try {
    await deleteMatch(id)
    matches.value = matches.value.filter((m) => m.id !== id)
  } catch (err: any) {
    error.value = err?.message ?? 'Suppression impossible'
  } finally {
    deletingId.value = ''
  }
}
</script>

<template>
  <div class="stack">
    <div class="card hero">
      <div>
        <h1>Dashboard coach</h1>
        <p class="subtitle">Vos derniers matchs analysés et un raccourci pour lancer un nouveau taggage.</p>
      </div>
      <div class="pill-row">
        <NuxtLink class="btn" to="/matches">+ Nouveau match</NuxtLink>
        <NuxtLink class="btn secondary" to="/team">Gérer l'équipe</NuxtLink>
      </div>
    </div>

    <div class="grid-2">
      <section class="card">
        <div class="section-title">Vue rapide</div>
        <div v-if="loading" class="muted">Chargement…</div>
        <div v-else class="grid-2">
          <div class="card">
            <div class="muted">Matchs total</div>
            <div style="font-size: 30px; font-weight: 800;">{{ matches.length }}</div>
          </div>
          <div class="card">
            <div class="muted">Événements tagués (derniers matchs)</div>
            <div style="font-size: 30px; font-weight: 800;">{{ eventsCount }}</div>
          </div>
          <div class="card">
            <div class="muted">En analyse</div>
            <div style="font-size: 24px; font-weight: 800;">{{ inProgressCount }}</div>
          </div>
          <div class="card">
            <div class="muted">Brouillons</div>
            <div style="font-size: 24px; font-weight: 800;">{{ draftCount }}</div>
          </div>
        </div>
        <div v-if="error" class="pill badge-danger" style="margin-top: 12px;">{{ error }}</div>
      </section>

      <section class="card">
        <div class="section-title">Créer un match</div>
        <MatchMetaForm @created="handleCreated" />
      </section>
    </div>

    <section class="card">
      <div class="section-title" style="justify-content: space-between; align-items: center;">
        <span>Derniers matchs</span>
        <span class="pill">{{ analyzedCount }} analysé(s)</span>
      </div>
      <div v-if="loading" class="muted">Chargement…</div>
      <div v-else-if="!matches.length" class="empty">Ajoutez un premier match pour démarrer.</div>
      <div v-else class="table-scroll">
        <table class="table">
          <thead>
            <tr>
              <th>Date</th>
              <th>Adversaire</th>
              <th>Compétition</th>
              <th>Statut</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="match in recentMatches" :key="match.id">
              <td>{{ dateLabel(match) }}</td>
              <td>{{ match.opponentName || 'Adversaire ?' }}</td>
              <td>{{ match.competition || '—' }}</td>
              <td>
                <span class="pill">{{ match.status }}</span>
              </td>
              <td style="text-align: right; display: flex; gap: 6px; justify-content: flex-end;">
                <button
                  type="button"
                  class="icon-btn danger"
                  :disabled="deletingId === match.id"
                  title="Supprimer le match"
                  @click="handleDelete(match.id)"
                >
                  <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <polyline points="3 6 5 6 21 6" />
                    <path d="M19 6l-.867 12.142A2 2 0 0 1 16.138 20H7.862a2 2 0 0 1-1.995-1.858L5 6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                  </svg>
                </button>
                <NuxtLink class="btn secondary" :to="`/matches/${match.id}/analyze`">Analyser</NuxtLink>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  </div>
</template>
