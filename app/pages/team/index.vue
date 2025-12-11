<script setup lang="ts">
import type { Player } from '~/types/player'
import type { Team } from '~/types/team'

definePageMeta({
	layout: 'default'
})

const { fetchTeams, createTeam } = useTeam()
const { fetchPlayers, createPlayer } = usePlayers()

const teams = ref<Team[]>([])
const players = ref<Player[]>([])
const activeTeamId = ref<string>('')
const loading = ref(true)
const playerLoading = ref(false)
const error = ref<string | null>(null)
const playerError = ref<string | null>(null)

const teamForm = reactive({
	name: '',
	category: '',
	clubName: ''
})

const playerForm = reactive({
	firstName: '',
	lastName: '',
	shirtNumber: '',
	position: ''
})

const activeTeam = computed(() => teams.value.find((t) => t.id === activeTeamId.value))
const playersForTeam = computed(() => players.value.filter((p) => p.teamId === activeTeamId.value))

const load = async () => {
	loading.value = true
	error.value = null
	try {
		const [fetchedTeams, fetchedPlayers] = await Promise.all([
			fetchTeams(),
			fetchPlayers()
		])
		teams.value = fetchedTeams
		players.value = fetchedPlayers
		if (!activeTeamId.value && fetchedTeams.length) {
			activeTeamId.value = fetchedTeams[0].id
		}
	} catch (err: any) {
		error.value = err?.message ?? 'Chargement impossible'
	} finally {
		loading.value = false
	}
}

onMounted(load)

const submitTeam = async () => {
	if (!teamForm.name) return
	try {
		const created = await createTeam({
			name: teamForm.name,
			category: teamForm.category || null,
			clubName: teamForm.clubName || null
		})
		teams.value = [created, ...teams.value]
		activeTeamId.value = created.id
		teamForm.name = ''
		teamForm.category = ''
		teamForm.clubName = ''
	} catch (err: any) {
		error.value = err?.message ?? 'Création impossible'
	}
}

const submitPlayer = async () => {
	if (!activeTeamId.value || !playerForm.firstName || !playerForm.lastName) return
	playerLoading.value = true
	playerError.value = null
	try {
		const created = await createPlayer({
			teamId: activeTeamId.value,
			firstName: playerForm.firstName,
			lastName: playerForm.lastName,
			shirtNumber: playerForm.shirtNumber ? Number(playerForm.shirtNumber) : null,
			position: playerForm.position || null
		})
		players.value = [created, ...players.value]
		playerForm.firstName = ''
		playerForm.lastName = ''
		playerForm.shirtNumber = ''
		playerForm.position = ''
	} catch (err: any) {
		playerError.value = err?.message ?? 'Ajout du joueur impossible'
	} finally {
		playerLoading.value = false
	}
}
</script>

<template>
	<div class="stack">
		<div class="card hero">
			<div>
				<h1>Mon équipe & joueurs</h1>
				<p class="subtitle">Centralisez le groupe, liez vos matches et taguez plus vite.</p>
			</div>
			<div class="pill">{{ teams.length }} équipe(s) · {{ players.length }} joueur(s)</div>
		</div>

		<div class="grid-2">
			<section class="card">
				<div class="section-title">Infos équipe</div>
				<div v-if="loading" class="muted">Chargement…</div>
				<div v-else-if="!teams.length" class="empty">Créez une équipe ci-dessous pour démarrer.</div>
				<div v-else class="stack">
					<label v-if="teams.length > 1">
						Équipe active
						<select v-model="activeTeamId" class="select">
							<option v-for="team in teams" :key="team.id" :value="team.id">{{ team.name }}</option>
						</select>
					</label>
					<div class="pill-row">
						<span class="pill">Nom · {{ activeTeam?.name }}</span>
						<span class="pill">Catégorie · {{ activeTeam?.category || 'Non renseignée' }}</span>
						<span class="pill">Club · {{ activeTeam?.clubName || 'Non renseigné' }}</span>
					</div>
				</div>
			</section>

			<section class="card">
				<form class="grid-2" @submit.prevent="submitTeam">
					<label>
						Nom d'équipe
						<input v-model="teamForm.name" class="input" required />
					</label>
					<label>
						Catégorie
						<input v-model="teamForm.category" class="input" placeholder="U18, Senior…" />
					</label>
					<label>
						Club
						<input v-model="teamForm.clubName" class="input" placeholder="Nom du club" />
					</label>
					<div style="align-self: end; display: flex; justify-content: flex-end;">
						<button class="btn" type="submit">Enregistrer</button>
					</div>
				</form>
				<div v-if="error" class="pill badge-danger">{{ error }}</div>
			</section>
		</div>

		<section class="card">
			<div class="section-title" style="justify-content: space-between; align-items: center;">
				<span>Joueurs</span>
				<span class="pill">{{ playersForTeam.length }} joueur(s)</span>
			</div>
			<div v-if="!activeTeamId" class="empty">Sélectionnez ou créez d'abord une équipe.</div>
			<div v-else class="stack">
				<form class="grid-2" @submit.prevent="submitPlayer">
					<label>
						Prénom
						<input v-model="playerForm.firstName" class="input" placeholder="Jean" required />
					</label>
					<label>
						Nom
						<input v-model="playerForm.lastName" class="input" placeholder="Dupont" required />
					</label>
					<label>
						Numéro
						<input v-model="playerForm.shirtNumber" class="input" type="number" min="0" placeholder="10" />
					</label>
					<label>
						Poste
						<input v-model="playerForm.position" class="input" placeholder="DC, MC…" />
					</label>
					<div style="align-self: end; display: flex; justify-content: flex-end;">
						<button class="btn" type="submit" :disabled="playerLoading">{{ playerLoading ? 'Ajout…' : '+ Ajouter un joueur' }}</button>
					</div>
				</form>
				<div v-if="playerError" class="pill badge-danger">{{ playerError }}</div>

				<div v-if="loading" class="muted">Chargement…</div>
				<div v-else-if="!playersForTeam.length" class="empty">Aucun joueur pour l'instant.</div>
				<div v-else class="table-scroll">
					<table class="table">
						<thead>
							<tr>
								<th>Nom</th>
								<th>Numéro</th>
								<th>Poste</th>
							</tr>
						</thead>
						<tbody>
							<tr v-for="player in playersForTeam" :key="player.id">
								<td>{{ player.firstName }} {{ player.lastName }}</td>
								<td>{{ player.shirtNumber ?? '—' }}</td>
								<td>{{ player.position || '—' }}</td>
							</tr>
						</tbody>
					</table>
				</div>
			</div>
		</section>
	</div>
</template>
