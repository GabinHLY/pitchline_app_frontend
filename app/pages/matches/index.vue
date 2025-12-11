<script setup lang="ts">
import MatchCard from '~/components/matches/MatchCard.vue'
import type { Match } from '~/types/match'

definePageMeta({
	layout: 'default'
})

const { fetchMatches, deleteMatch } = useMatches()
const matches = ref<Match[]>([])
const loading = ref(true)
const error = ref<string | null>(null)
const deletingId = ref('')

const load = async () => {
	loading.value = true
	error.value = null
	try {
		matches.value = await fetchMatches()
	} catch (err: any) {
		error.value = err?.message ?? 'Impossible de charger les matches'
	} finally {
		loading.value = false
	}
}

onMounted(load)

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
				<h1>Vos matches</h1>
				<p class="subtitle">Retrouvez la liste et lancez une analyse en un clic.</p>
			</div>
			<div class="pill-row" style="justify-content: flex-end;">
				<div class="pill">{{ matches.length }} match(es)</div>
				<NuxtLink class="btn" to="/matches/new">+ Nouveau match</NuxtLink>
			</div>
		</div>

		<div class="stack">
			<div class="section-title">Historique</div>
			<div v-if="loading" class="muted">Chargement…</div>
			<div v-else-if="error" class="pill badge-danger">{{ error }}</div>
			<div v-else-if="!matches.length" class="empty">Ajoutez votre premier match via le bouton « + Nouveau match ».</div>
			<div v-else class="stack">
				<MatchCard
					v-for="match in matches"
					:key="match.id"
					:match="match"
					:deleting="deletingId === match.id"
					@delete="handleDelete"
				/>
			</div>
		</div>
	</div>
</template>
