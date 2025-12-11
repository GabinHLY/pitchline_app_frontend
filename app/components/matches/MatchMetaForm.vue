<template>
	<div class="stack">
		<div class="pill-row" style="justify-content: flex-start; gap: 8px;">
			<div
				v-for="(stepLabel, index) in stepLabels"
				:key="stepLabel"
				class="pill"
				:style="currentStep === index ? 'background: #1a1a1a; border-color: var(--primary-strong);' : ''"
			>
				{{ index + 1 }}. {{ stepLabel }}
			</div>
		</div>

		<form class="stack" @submit.prevent="handlePrimaryAction">
			<div v-if="currentStep === 0" class="stack">
				<div class="section-title">Infos match</div>

				<label>
					Équipe
					<select v-model="form.teamId" class="select" required>
						<option value="" disabled>Choisir une équipe</option>
						<option v-for="team in teams" :key="team.id" :value="team.id">{{ team.name }}</option>
					</select>
				</label>

				<div class="grid-2">
					<label>
						Adversaire
						<input v-model="form.opponentName" class="input" placeholder="OM, PSG…" required />
					</label>
					<label>
						Compétition
						<input v-model="form.competition" class="input" placeholder="Ligue, amical…" />
					</label>
				</div>

				<div class="grid-2">
					<label>
						Coup d'envoi
						<input v-model="form.kickoffAt" class="input" type="datetime-local" required />
					</label>
					<label>
						Home/Away
						<select v-model="form.homeAway" class="select" required>
							<option value="HOME">Domicile</option>
							<option value="AWAY">Extérieur</option>
						</select>
					</label>
				</div>

				<label>
					Catégorie
					<input :value="currentTeam?.category ?? ''" class="input" placeholder="Non renseignée" readonly />
				</label>

				<div class="muted">Étape 1/3 : renseignez les métadonnées du match.</div>
			</div>

			<div v-else-if="currentStep === 1" class="stack">
				<div class="section-title">Effectif (titulaire / remplaçants)</div>
				<div class="muted">Sélectionnez vos joueurs. Vous pouvez ajouter un joueur manquant.</div>

				<div class="pill-row" style="gap: 8px;">
					<div class="pill">{{ starters.length }} titulaires</div>
					<div class="pill">{{ substitutes.length }} remplaçants</div>
					<div class="pill">{{ teamPlayers.length }} joueurs dispo</div>
				</div>

				<div class="grid-2 stack">
					<div class="stack">
						<div class="subtitle">Titulaire</div>
						<div v-if="loadingPlayers" class="muted">Chargement de l'effectif…</div>
						<div v-else-if="!teamPlayers.length" class="empty">Aucun joueur pour cette équipe.</div>
						<div v-else class="pill-row" style="flex-wrap: wrap; gap: 8px;">
							<label v-for="player in teamPlayers" :key="player.id" class="pill" style="cursor: pointer;">
								<input
									v-model="starters"
									class="checkbox"
									type="checkbox"
									:value="player.id"
									@change="() => removeIfInOtherList(player.id, 'sub')"
								/>
								{{ player.firstName }} {{ player.lastName }}
							</label>
						</div>
					</div>

					<div class="stack">
						<div class="subtitle">Remplaçants</div>
						<div v-if="loadingPlayers" class="muted">Chargement de l'effectif…</div>
						<div v-else-if="!teamPlayers.length" class="empty">Aucun joueur pour cette équipe.</div>
						<div v-else class="pill-row" style="flex-wrap: wrap; gap: 8px;">
							<label v-for="player in teamPlayers" :key="player.id" class="pill" style="cursor: pointer;">
								<input
									v-model="substitutes"
									class="checkbox"
									type="checkbox"
									:value="player.id"
									@change="() => removeIfInOtherList(player.id, 'start')"
								/>
								{{ player.firstName }} {{ player.lastName }}
							</label>
						</div>
					</div>
				</div>

				<div class="card" style="background: #f9fafb;">
					<div class="subtitle" style="display: flex; justify-content: space-between; align-items: center;">
						<span>Ajouter un joueur</span>
						<button class="btn secondary" type="button" @click="toggleNewPlayer">{{ showNewPlayer ? 'Fermer' : 'Ajouter' }}</button>
					</div>
					<div v-if="showNewPlayer" class="grid-2" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(160px, 1fr)); gap: 10px; align-items: flex-end;">
						<label class="stack">
							<span>Prénom</span>
							<input v-model="newPlayer.firstName" class="input" required />
						</label>
						<label class="stack">
							<span>Nom</span>
							<input v-model="newPlayer.lastName" class="input" required />
						</label>
						<label class="stack">
							<span>#</span>
							<input v-model="newPlayer.shirtNumber" class="input" inputmode="numeric" placeholder="Numéro" />
						</label>
						<label class="stack" style="grid-column: span 2;">
							<span>Poste (optionnel)</span>
							<input v-model="newPlayer.position" class="input" placeholder="Ex: DC, MOC" />
						</label>
						<button
							class="btn"
							type="button"
							:disabled="savingPlayer || !newPlayer.firstName || !newPlayer.lastName"
							@click="addPlayer"
						>
							{{ savingPlayer ? 'Ajout…' : 'Enregistrer le joueur' }}
						</button>
					</div>
				</div>
			</div>

			<div v-else class="stack">
						<div class="section-title">Vidéo</div>
						<p class="muted">Déposez le fichier vidéo ou collez un lien. Vous pourrez le remplacer plus tard.</p>

						<div
							class="dropzone"
							:class="{ 'is-active': dragActive }"
							role="button"
							tabindex="0"
							@click="openFileDialog"
							@dragenter.prevent="dragActive = true"
							@dragover.prevent="dragActive = true"
							@dragleave.prevent="dragActive = false"
							@drop.prevent="handleDrop"
						>
							<input
								ref="fileInput"
								type="file"
								accept="video/*"
								style="display: none;"
								@change="handleFileChange"
							/>
							<div class="stack" style="align-items: center; text-align: center; gap: 8px;">
								<div class="pill" style="background: #0b0b0b;">Glissez-déposez une vidéo</div>
								<div class="muted">Formats vidéo acceptés, taille max 5 Go</div>
								<div class="pill-row" style="gap: 8px;">
									<button class="btn secondary" type="button">Choisir un fichier</button>
									<span class="muted">ou déposez-le ici</span>
								</div>
								<div v-if="videoFile" class="pill-row" style="gap: 8px; align-items: center;">
									<div class="pill">{{ videoFile.name }} · {{ humanFileSize(videoFile.size) }}</div>
									<button class="btn secondary" type="button" @click.stop="clearVideoFile">Retirer</button>
								</div>
							</div>
						</div>

						<label>
							Lien vidéo
							<input v-model="form.videoPath" class="input" placeholder="https://…" type="url" />
						</label>

				<div class="grid-2" style="align-items: center;">
					<div class="pill-row" style="gap: 8px;">
						<button class="btn secondary" type="button" @click="previous">Retour</button>
								<button class="btn" type="submit" :disabled="loading">{{ loading ? (uploadingVideo ? 'Téléversement…' : 'Création…') : 'Terminer et analyser' }}</button>
					</div>
					<div class="muted">Étape 3/3 : vidéo optionnelle, le match sera créé en brouillon.</div>
				</div>
			</div>

			<div v-if="currentStep < 2" class="grid-2" style="align-items: center;">
				<button
					class="btn secondary"
					type="button"
					:disabled="currentStep === 0"
					@click="previous"
				>
					Retour
				</button>
				<button
					v-if="currentStep < 2"
					class="btn"
					type="submit"
					:disabled="loading || !canContinue"
				>
					Suivant
				</button>
			</div>

			<div v-if="error" class="pill badge-danger">{{ error }}</div>
		</form>
	</div>
</template>

<script setup lang="ts">
import type { Match } from '~/types/match'
import type { Player } from '~/types/player'
import type { Team } from '~/types/team'

const emit = defineEmits<{ (e: 'created', match: Match): void }>()

const { fetchTeams } = useTeam()
const { fetchPlayers, createPlayer } = usePlayers()
const { createMatch, uploadMatchVideo } = useMatches()

const stepLabels = ['Infos', 'Effectif', 'Vidéo']
const currentStep = ref(0)

const teams = ref<Team[]>([])
const players = ref<Player[]>([])
const loadingPlayers = ref(false)
const loading = ref(false)
const error = ref<string | null>(null)

const form = reactive({
	teamId: '' as string,
	opponentName: '',
	competition: '',
	kickoffAt: '',
	homeAway: 'HOME' as Match['homeAway'],
	videoPath: ''
})

const videoFile = ref<File | null>(null)
const dragActive = ref(false)
const uploadingVideo = ref(false)
const fileInput = ref<HTMLInputElement | null>(null)

const starters = ref<string[]>([])
const substitutes = ref<string[]>([])

const showNewPlayer = ref(false)
const savingPlayer = ref(false)
const newPlayer = reactive({
	firstName: '',
	lastName: '',
	shirtNumber: '',
	position: ''
})

const currentTeam = computed(() => teams.value.find((team) => team.id === form.teamId))
const teamPlayers = computed(() => players.value.filter((p) => p.teamId === form.teamId))

const removeIfInOtherList = (playerId: string, other: 'start' | 'sub') => {
	if (other === 'sub') {
		substitutes.value = substitutes.value.filter((id) => id !== playerId)
	} else {
		starters.value = starters.value.filter((id) => id !== playerId)
	}
}

const toggleNewPlayer = () => {
	showNewPlayer.value = !showNewPlayer.value
}

const humanFileSize = (bytes: number) => {
	if (!bytes) return '0 o'
	const units = ['o', 'Ko', 'Mo', 'Go']
	const power = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1)
	const size = bytes / Math.pow(1024, power)
	return `${size.toFixed(size >= 10 ? 0 : 1)} ${units[power]}`
}

const handleFiles = (files: FileList | null) => {
	if (!files?.length) return
	const [file] = files
	if (!file.type.startsWith('video/')) {
		error.value = 'Le fichier doit être une vidéo.'
		return
	}
	videoFile.value = file
	error.value = null
}

const handleDrop = (event: DragEvent) => {
	dragActive.value = false
	handleFiles(event.dataTransfer?.files ?? null)
}

const handleFileChange = (event: Event) => {
	const target = event.target as HTMLInputElement
	handleFiles(target.files)
	if (target) {
		target.value = ''
	}
}

const openFileDialog = () => {
	fileInput.value?.click()
}

const clearVideoFile = () => {
	videoFile.value = null
}

const loadInitialData = async () => {
	try {
		teams.value = await fetchTeams()
	} catch (err: any) {
		error.value = err?.data?.message ?? err?.message ?? 'Impossible de charger les équipes'
	}
	loadingPlayers.value = true
	try {
		players.value = await fetchPlayers()
	} catch (err: any) {
		error.value = err?.data?.message ?? err?.message ?? 'Impossible de charger les joueurs'
	} finally {
		loadingPlayers.value = false
	}
	if (teams.value.length) {
		form.teamId = teams.value[0].id
	}
}

onMounted(loadInitialData)

watch(
	() => form.teamId,
	() => {
		// Keep selections in sync when switching teams.
		const ids = new Set(teamPlayers.value.map((p) => p.id))
		starters.value = starters.value.filter((id) => ids.has(id))
		substitutes.value = substitutes.value.filter((id) => ids.has(id))
	}
)

const addPlayer = async () => {
	if (!form.teamId || !newPlayer.firstName || !newPlayer.lastName) return
	savingPlayer.value = true
	try {
		const created = await createPlayer({
			teamId: form.teamId,
			firstName: newPlayer.firstName,
			lastName: newPlayer.lastName,
			shirtNumber: newPlayer.shirtNumber ? Number(newPlayer.shirtNumber) : null,
			position: newPlayer.position || null,
			isActive: true
		})
		players.value.push(created)
		showNewPlayer.value = false
		newPlayer.firstName = ''
		newPlayer.lastName = ''
		newPlayer.shirtNumber = ''
		newPlayer.position = ''
	} catch (err: any) {
		error.value = err?.data?.message ?? err?.message ?? 'Impossible de créer le joueur'
	} finally {
		savingPlayer.value = false
	}
}

const canContinue = computed(() => {
	if (currentStep.value === 0) {
		return Boolean(form.teamId && form.opponentName && form.kickoffAt && form.homeAway)
	}
	return true
})

const previous = () => {
	if (currentStep.value > 0) {
		currentStep.value -= 1
		error.value = null
	}
}

const handlePrimaryAction = async () => {
	error.value = null
	if (currentStep.value < 2) {
		if (!canContinue.value) {
			error.value = 'Merci de remplir les champs obligatoires.'
			return
		}
		currentStep.value += 1
		return
	}
	await submit()
}

const submit = async () => {
	if (!form.teamId) return
	loading.value = true
	uploadingVideo.value = false
	error.value = null
	try {
		let videoPath: string | null = form.videoPath || null
		if (videoFile.value) {
			uploadingVideo.value = true
			const uploaded = await uploadMatchVideo(videoFile.value)
			videoPath = uploaded.path
		}
		const created = await createMatch({
			teamId: form.teamId,
			opponentName: form.opponentName,
			competition: form.competition,
			kickoffAt: form.kickoffAt || null,
			homeAway: form.homeAway,
			videoPath
		})
		emit('created', created)
		videoFile.value = null
	} catch (err: any) {
		error.value = err?.data?.message ?? err?.message ?? 'Création impossible'
	} finally {
		uploadingVideo.value = false
		loading.value = false
	}
}
</script>
