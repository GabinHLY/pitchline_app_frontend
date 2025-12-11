<template>
	<header class="header">
		<div class="brand">
			<div>
				<div><NuxtLink to="/"><img src="../../assets/img/logo.svg" alt="Pitchline Logo" class="logo"></NuxtLink></div>
			</div>
		</div>

		<nav>
			<NuxtLink to="/">Dashboard</NuxtLink>
			<NuxtLink to="/matches">Matches</NuxtLink>
			<NuxtLink to="/team">Team</NuxtLink>
		</nav>

		<div v-if="isAuthenticated" class="pill">
			<span class="status-dot"></span>
			<span>{{ user?.fullName }}</span>
			<button class="btn secondary" type="button" @click="logout">Se déconnecter</button>
		</div>
		<NuxtLink v-else class="btn secondary" to="/login">Se connecter</NuxtLink>
	</header>
</template>

<script setup lang="ts">
const { user, isAuthenticated, logout } = useAuth()
</script>
