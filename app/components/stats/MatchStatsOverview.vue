<template>
	<div class="stack">
		<div class="section-title">Synthèse</div>
		<div class="grid-2">
			<div class="card">
				<div class="muted">Total actions</div>
				<div style="font-size: 32px; font-weight: 800;">{{ events.length }}</div>
			</div>
			<div class="card">
				<div class="muted">Répartition</div>
				<div class="pill-row">
					<span class="pill badge-success">Nous · {{ usCount }}</span>
					<span class="pill badge-danger">Adversaire · {{ oppCount }}</span>
				</div>
			</div>
			<div class="card">
				<div class="muted">Premier événement</div>
				<div style="font-weight: 700;">{{ firstTime }}</div>
			</div>
			<div class="card">
				<div class="muted">Dernier événement</div>
				<div style="font-weight: 700;">{{ lastTime }}</div>
			</div>
		</div>
	</div>
</template>

<script setup lang="ts">
import type { MatchEvent } from '~/types/event'
import { formatSeconds } from '~/utils/time'

const props = defineProps<{ events: MatchEvent[] }>()

const usCount = computed(() => props.events.filter((e) => e.teamSide === 'US').length)
const oppCount = computed(() => props.events.filter((e) => e.teamSide === 'OPPONENT').length)

const firstTime = computed(() => {
	if (!props.events.length) return '—'
	const earliest = Math.min(...props.events.map((e) => e.timestampSec))
	return formatSeconds(earliest)
})

const lastTime = computed(() => {
	if (!props.events.length) return '—'
	const latest = Math.max(...props.events.map((e) => e.timestampSec))
	return formatSeconds(latest)
})
</script>
