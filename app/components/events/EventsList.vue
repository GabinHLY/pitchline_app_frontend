<template>
	<div class="stack">
		<div class="section-title">Timeline</div>

		<div v-if="!events?.length" class="empty">Aucun événement pour l'instant.</div>

		<div v-else class="table-scroll">
			<table class="table">
				<thead>
					<tr>
						<th>Temps</th>
						<th>Équipe</th>
						<th>Type</th>
						<th>Joueur</th>
						<th>Commentaire</th>
						<th></th>
					</tr>
				</thead>
				<tbody>
					<tr v-for="evt in events" :key="evt.id">
						<td>{{ formatSeconds(evt.timestampSec) }}</td>
						<td>
							<span class="pill" :class="evt.teamSide === 'US' ? 'badge-success' : 'badge-danger'">
								{{ evt.teamSide === 'US' ? 'Nous' : 'Adversaire' }}
							</span>
						</td>
						<td>{{ eventLabel(evt.eventTypeId) }}</td>
						<td class="muted">{{ playerLabel(evt.playerId) }}</td>
						<td class="muted">{{ evt.comment || '—' }}</td>
						<td style="text-align: right;">
							<button
								class="btn secondary"
								type="button"
								:disabled="props.deletingId === evt.id"
								@click="emitDelete(evt.id)"
							>
								{{ props.deletingId === evt.id ? 'Suppression…' : 'Supprimer' }}
							</button>
						</td>
					</tr>
				</tbody>
			</table>
		</div>
	</div>
</template>

<script setup lang="ts">
import type { MatchEvent, EventTypeOption } from '~/types/event'
import type { Player } from '~/types/player'
import { formatSeconds } from '~/utils/time'

const props = defineProps<{ events: MatchEvent[]; players?: Player[]; deletingId?: string }>()
const emit = defineEmits<{ (e: 'delete', id: string): void }>()

const emitDelete = (id: string) => emit('delete', id)

const { get } = useApi()
const eventTypes = ref<EventTypeOption[]>([])
const playerMap = computed(() => new Map((props.players || []).map((p) => [p.id, p])))

const eventLabel = (id: number) => eventTypes.value.find((t) => t.id === id)?.label ?? `Type #${id}`
const playerLabel = (playerId?: string | null) => {
	if (!playerId) return '—'
	const player = playerMap.value.get(playerId)
	if (!player) return '—'
	const shirt = player.shirtNumber ? `#${player.shirtNumber} ` : ''
	return `${shirt}${player.firstName} ${player.lastName}`
}

onMounted(async () => {
	eventTypes.value = await get<EventTypeOption[]>('/event-types')
})
</script>
