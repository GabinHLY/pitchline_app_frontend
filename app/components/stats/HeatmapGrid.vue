<template>
	<div class="stack">
		<div class="section-title">Zones attaquées</div>
		<div class="heat-grid">
			<div v-for="zone in pitchZones" :key="zone.id" class="heat-cell">
				<strong>{{ zone.label }}</strong>
				<small>{{ zone.code }}</small>
				<div style="margin-top: 6px; font-size: 18px; font-weight: 800;">
					{{ countFor(zone.id) }}
				</div>
			</div>
		</div>
	</div>
</template>

<script setup lang="ts">
import type { MatchEvent, PitchZoneOption } from '~/types/event'

const props = defineProps<{ events: MatchEvent[] }>()
const { get } = useApi()

const pitchZones = ref<PitchZoneOption[]>([])

const countFor = (zoneId: number) => props.events.filter((e) => e.pitchZoneId === zoneId).length

onMounted(async () => {
	pitchZones.value = await get<PitchZoneOption[]>('/pitch-zones')
})
</script>
