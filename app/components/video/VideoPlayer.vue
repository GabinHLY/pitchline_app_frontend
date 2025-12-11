<template>
	<div class="video-frame">
		<video
			v-if="videoUrl"
			ref="videoEl"
			:src="videoUrl"
			controls
			style="width: 100%; height: 100%; object-fit: cover;"
		/>
		<div v-else class="empty" style="padding: 20px;">
			Aucun flux vidéo fourni pour ce match.
		</div>
	</div>
</template>

<script setup lang="ts">
const videoEl = ref<HTMLVideoElement | null>(null)

defineProps<{ videoUrl?: string | null }>()

// Expose the current playback time so callers can timestamp events automatically.
defineExpose({
	getCurrentTime: () => videoEl.value?.currentTime ?? 0
})
</script>
