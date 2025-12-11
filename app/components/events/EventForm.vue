<template>
	<form class="stack" @submit.prevent="onSubmit">
		<div class="section-title">Nouvel événement</div>

		<div class="grid-2">
			<label>
				Type d'action
				<select v-model.number="form.eventTypeId" class="select" required>
					<option value="" disabled>Choisir</option>
					<option v-for="type in eventTypes" :key="type.id" :value="type.id">
						{{ type.label }} ({{ type.code }})
					</option>
				</select>
			</label>

			<label>
				Horodatage (mm:ss)
				<input v-model="form.timestamp" class="input" placeholder="12:34" required />
			</label>
		</div>

		<div class="grid-2">
			<label>
				Camp concerné
				<select v-model="form.teamSide" class="select" required>
					<option value="US">Nous</option>
					<option value="OPPONENT">Adversaire</option>
				</select>
			</label>

			<label>
				Joueur (optionnel)
				<input v-model="form.playerId" class="input" placeholder="ID joueur" />
			</label>
		</div>

		<label>
			Commentaire
			<textarea v-model="form.comment" class="textarea" placeholder="Détail ou intention"></textarea>
		</label>

		<div v-if="error" class="pill badge-danger">{{ error }}</div>

		<div class="grid-2" style="align-items: center;">
			<div class="muted">Les actions sont ajoutées immédiatement à la liste.</div>
			<button class="btn" type="submit" :disabled="loading || !form.eventTypeId">
				{{ loading ? 'Ajout…' : 'Ajouter' }}
			</button>
		</div>
	</form>
</template>

<script setup lang="ts">
import type { MatchEvent, EventTypeOption } from '~/types/event'
import { parseClockInput } from '~/utils/time'

const emit = defineEmits<{
	(e: 'submit', payload: Omit<MatchEvent, 'id' | 'matchId' | 'createdAt'>): void
}>()

const { get } = useApi()

const eventTypes = ref<EventTypeOption[]>([])
const loading = ref(false)
const error = ref<string | null>(null)

const form = reactive({
	eventTypeId: undefined as number | undefined,
	teamSide: 'US' as MatchEvent['teamSide'],
	timestamp: '0:00',
	playerId: '',
	comment: ''
})

const fetchMeta = async () => {
	try {
		eventTypes.value = (await get<EventTypeOption[]>('/event-types')).filter((t) => t.isActive !== false)
	} catch (err: any) {
		error.value = err?.message ?? 'Impossible de charger les listes'
	}
}

onMounted(fetchMeta)

const onSubmit = async () => {
	if (!form.eventTypeId) return
	loading.value = true
	error.value = null
	try {
		emit('submit', {
			eventTypeId: form.eventTypeId,
			teamSide: form.teamSide,
			playerId: form.playerId || null,
			comment: form.comment || null,
			timestampSec: parseClockInput(form.timestamp)
		})
		form.comment = ''
	} catch (err: any) {
		error.value = err?.message ?? 'Impossible de créer l\'événement'
	} finally {
		loading.value = false
	}
}
</script>
