<template>
	<div class="card" style="display: grid; gap: 10px;">
		<div class="list-row">
			<div>
				<div style="font-size: 18px; font-weight: 800;">vs {{ match.opponentName || 'Adversaire ?' }}</div>
				<div class="muted">{{ dateLabel }} • {{ match.competition || 'Compétition à définir' }}</div>
			</div>
			<div class="pill-row" style="gap: 6px;">
				<button
					type="button"
					class="icon-btn danger"
					:title="props.deleting ? 'Suppression…' : 'Supprimer le match'"
					:disabled="props.deleting"
					@click="$emit('delete', match.id)"
			>
					<svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
						<polyline points="3 6 5 6 21 6" />
						<path d="M19 6l-.867 12.142A2 2 0 0 1 16.138 20H7.862a2 2 0 0 1-1.995-1.858L5 6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
					</svg>
				</button>
				<NuxtLink class="btn secondary" :to="`/matches/${match.id}/analyze`">Analyser</NuxtLink>
			</div>
		</div>

		<div class="pill-row">
			<span class="pill">{{ match.homeAway ?? 'HOME' }}</span>
			<span class="pill">Statut · {{ match.status }}</span>
			<span class="pill">Vidéo · {{ match.videoStatus }}</span>
		</div>
	</div>
</template>

<script setup lang="ts">
import type { Match } from '~/types/match'

const props = defineProps<{ match: Match; deleting?: boolean }>()
defineEmits<{ (e: 'delete', id: string): void }>()

const dateLabel = computed(() => {
	if (!props.match.kickoffAt) return 'Date à confirmer'
	const date = new Date(props.match.kickoffAt)
	return date.toLocaleString(undefined, { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
})
</script>
