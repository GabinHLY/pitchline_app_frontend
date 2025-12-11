<template>
	<div>
		<AppHeader />
		<main class="page-shell">
			<slot />
		</main>
	</div>
</template>

<script setup lang="ts">
import AppHeader from '~/components/layout/AppHeader.vue'
</script>
