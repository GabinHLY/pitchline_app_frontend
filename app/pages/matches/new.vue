<script setup lang="ts">
import MatchMetaForm from '~/components/matches/MatchMetaForm.vue'
import type { Match } from '~/types/match'

definePageMeta({
	layout: 'default'
})

const router = useRouter()

const handleCreated = (match: Match) => {
	router.push(`/matches/${match.id}/analyze`)
}
</script>

<template>
	<div class="stack">
		<div class="card hero">
			<div>
				<h1>Nouveau match</h1>
				<p class="subtitle">3 étapes : infos, effectif, vidéo puis direction l'analyse.</p>
			</div>
		</div>

		<section class="card">
			<MatchMetaForm @created="handleCreated" />
		</section>
	</div>
</template>
