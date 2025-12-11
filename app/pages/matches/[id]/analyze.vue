<script setup lang="ts">
import { useRoute, useRouter } from '#imports'
import VideoPlayer from '~/components/video/VideoPlayer.vue'
import EventsList from '~/components/events/EventsList.vue'
import MatchStatsOverview from '~/components/stats/MatchStatsOverview.vue'
import { formatSeconds } from '~/utils/time'
import type { EventTypeOption, MatchEvent } from '~/types/event'
import type { Player } from '~/types/player'
import type { SharedReport } from '~/types/report'

definePageMeta({
  layout: 'default'
})

const route = useRoute()
const router = useRouter()
const matchId = route.params.id as string
const videoPlayerRef = ref<InstanceType<typeof VideoPlayer> | null>(null)

const { fetchMatch } = useMatches()
const { fetchEvents, createEvent, deleteEvent } = useEvents()
const { fetchPlayers } = usePlayers()
const { get } = useApi()
const { createSharedReport } = useSharedReports()

const match = ref<any>(null)
const events = ref<MatchEvent[]>([])
const eventTypes = ref<EventTypeOption[]>([])
const players = ref<Player[]>([])
const categoryFilters = ['OFFENSE', 'DEFENSE', 'TRANSITION'] as const
const selectedCategory = ref<(typeof categoryFilters)[number]>('OFFENSE')
const activeTab = ref<'play' | 'stats'>('play')
const eventError = ref<string | null>(null)
const deletingId = ref<string>('')
const openInlineId = ref<number | null>(null)
const selectedEventTypeId = ref<number | null>(null)
const capturedTimestamp = ref(0)
const modalError = ref<string | null>(null)
const submitting = ref(false)
const reportSubmitting = ref(false)
const reportMessage = ref<string | null>(null)
const reportError = ref<string | null>(null)
const modalForm = reactive({
  playerId: '',
  comment: '',
  teamSide: 'US' as MatchEvent['teamSide']
})

const selectedEventType = computed(() => eventTypes.value.find((t) => t.id === selectedEventTypeId.value))
const formattedTimestamp = computed(() => formatSeconds(capturedTimestamp.value))
const captureTimestamp = () => Math.floor(videoPlayerRef.value?.getCurrentTime?.() ?? 0)
const filteredEventTypes = computed(() =>
  eventTypes.value.filter((t) => (t.category || 'OTHER') === selectedCategory.value)
)
const categoryClass = (type: EventTypeOption) => {
  if (type.category === 'OFFENSE') return 'chip-offense'
  if (type.category === 'DEFENSE') return 'chip-defense'
  if (type.category === 'TRANSITION') return 'chip-transition'
  return 'chip-generic'
}
const inferTeamSide = (type?: EventTypeOption) => {
  if (!type) return 'US'
  const code = (type.code || '').toUpperCase()
  const label = (type.label || '').toLowerCase()
  if (code.includes('OPP') || code.includes('AGAINST') || label.includes('advers')) return 'OPPONENT'
  return 'US'
}

onMounted(async () => {
  try {
    const [matchData, eventsData, types, roster] = await Promise.all([
      fetchMatch(matchId),
      fetchEvents(matchId),
      get<EventTypeOption[]>('/event-types'),
      fetchPlayers()
    ])
    match.value = matchData
    events.value = eventsData
    eventTypes.value = types.filter((t) => t.isActive !== false)
    players.value = roster
  } catch (err: any) {
    eventError.value = err?.message ?? 'Impossible de charger les données'
  }
})

const handleDeleteEvent = async (id: string) => {
  deletingId.value = id
  eventError.value = null
  try {
    await deleteEvent(id)
    events.value = events.value.filter((evt) => evt.id !== id)
  } catch (err: any) {
    eventError.value = err?.message ?? "Suppression impossible"
  } finally {
    deletingId.value = ''
  }
}

const openInlineForm = (eventTypeId: number) => {
  // Toggle to close when clicking the same event type
  if (openInlineId.value === eventTypeId) {
    openInlineId.value = null
    selectedEventTypeId.value = null
    return
  }

  const type = eventTypes.value.find((t) => t.id === eventTypeId) || null
  selectedEventTypeId.value = eventTypeId
  openInlineId.value = eventTypeId
  modalForm.playerId = ''
  modalForm.comment = ''
  modalForm.teamSide = inferTeamSide(type || undefined)
  capturedTimestamp.value = captureTimestamp()
  modalError.value = null
}

const handleCreateEvent = async () => {
  if (!selectedEventType.value) {
    modalError.value = 'Choisissez un type d\'action.'
    return
  }
  submitting.value = true
  modalError.value = null
  try {
    const timestampSec = captureTimestamp() || capturedTimestamp.value
    const payload: Omit<MatchEvent, 'id'> = {
      matchId,
      eventTypeId: selectedEventType.value.id,
      timestampSec,
      teamSide: modalForm.teamSide,
      playerId: modalForm.playerId || null,
      comment: modalForm.comment || null
    }
    const created = await createEvent(payload)
    events.value.push(created)
    openInlineId.value = null
    selectedEventTypeId.value = null
  } catch (err: any) {
    modalError.value = err?.message ?? 'Impossible d\'ajouter l\'action'
  } finally {
    submitting.value = false
  }
}

const handleGenerateReport = async () => {
  reportSubmitting.value = true
  reportMessage.value = null
  reportError.value = null
  try {
    await createSharedReport({ matchId })
    router.push(`/matches/${matchId}/report`)
  } catch (err: any) {
    reportError.value = err?.message ?? 'Impossible de générer le rapport'
  } finally {
    reportSubmitting.value = false
  }
}
</script>

<template>
	<div class="stack">
      <div class="card hero">
        <div>
          <h1>Analyse du match</h1>
          <p class="subtitle">Ajoutez vos tags en temps réel.</p>
        </div>
        <div class="hero-actions">
          <NuxtLink class="btn secondary" :to="`/matches/${matchId}/report`">Voir le rapport</NuxtLink>
          <div class="pill">{{ events.length }} actions</div>
        </div>
      </div>

      <div class="pill-row">
        <button class="btn" :class="{ secondary: activeTab !== 'play' }" type="button" @click="activeTab = 'play'">
          Vidéo & tags
        </button>
        <button class="btn" :class="{ secondary: activeTab !== 'stats' }" type="button" @click="activeTab = 'stats'">
          Stats
        </button>
      </div>

      <div v-if="activeTab === 'play'" class="stack">
        <section class="card video-card">
          <div class="video-grid">
            <div class="video-pane">
              <VideoPlayer ref="videoPlayerRef" :video-url="match?.videoPath" />
            </div>

            <div class="event-overlay">
              <div class="overlay-header">
                <div>
                  <div class="section-title" style="margin-bottom: 2px;">Ajouter un événement</div>
                  <p class="muted" style="margin: 0;">Choisissez une catégorie puis une action.</p>
                </div>
                <div class="filter-row">
                  <button
                    v-for="cat in categoryFilters"
                    :key="cat"
                    type="button"
                    class="filter-btn"
                    :class="{ active: selectedCategory === cat }"
                    @click="selectedCategory = cat"
                  >
                    {{ cat === 'OFFENSE' ? 'Offense' : cat === 'DEFENSE' ? 'Défense' : 'Transition' }}
                  </button>
                </div>
              </div>

              <div class="overlay-list" v-if="eventTypes.length">
                <div v-for="type in filteredEventTypes" :key="type.id" class="event-block">
                  <button
                    type="button"
                    class="event-chip"
                    :class="[{ active: openInlineId === type.id }, categoryClass(type)]"
                    @click="openInlineForm(type.id)"
                  >
                    <div class="chip-main">
                      <span class="chip-label">{{ type.label }}</span>
                      <div class="chip-sub">
                        <span class="chip-code">{{ type.code }}</span>
                        <span v-if="type.category" class="chip-pill">{{ type.category }}</span>
                      </div>
                    </div>
                    <span class="chip-arrow">{{ openInlineId === type.id ? '−' : '+' }}</span>
                  </button>

                  <div v-if="openInlineId === type.id" class="inline-form">
                    <div class="inline-grid">
                      <label>
                        Joueur concerné
                        <select v-model="modalForm.playerId" class="select">
                          <option value="">Aucun</option>
                          <option v-for="player in players" :key="player.id" :value="player.id">
                            {{ player.shirtNumber ? `#${player.shirtNumber} ` : '' }}{{ player.firstName }} {{ player.lastName }}
                          </option>
                        </select>
                      </label>
                    </div>

                    <label>
                      Commentaire
                      <textarea v-model="modalForm.comment" class="textarea" placeholder="Détail ou intention"></textarea>
                    </label>

                    <div class="timestamp-pill">
                      <span class="status-dot" />
                      Horodatage capturé automatiquement : {{ formattedTimestamp }}
                    </div>

                    <div v-if="modalError" class="inline-error">{{ modalError }}</div>

                    <div class="inline-actions">
                      <button class="btn secondary" type="button" :disabled="submitting" @click="openInlineId = null">
                        Annuler
                      </button>
                      <button class="btn" type="button" :disabled="submitting" @click="handleCreateEvent">
                        {{ submitting ? 'Ajout…' : 'Ajouter' }}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
              <div v-else class="empty">Aucun type d'action actif.</div>
            </div>
          </div>
        </section>

        <section class="card">
          <EventsList :events="events" :players="players" :deleting-id="deletingId" @delete="handleDeleteEvent" />
          <div v-if="eventError" class="pill badge-danger" style="margin-top: 10px;">{{ eventError }}</div>
          <div v-if="reportMessage" class="pill badge-success" style="margin-top: 10px;">{{ reportMessage }}</div>
          <div v-if="reportError" class="pill badge-danger" style="margin-top: 10px;">{{ reportError }}</div>
        </section>
      </div>

      <div v-else class="stack">
        <div class="card">
          <MatchStatsOverview :events="events" />
        </div>
      </div>

    </div>
</template>

<style scoped>
.badge-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 4px;
}

.filter-row {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
  margin-bottom: 10px;
}

.filter-btn {
  border: 1px solid rgba(255, 255, 255, 0.1);
  background: rgba(30, 30, 30, 0.6);
  color: var(--text);
  padding: 6px 12px;
  border-radius: 999px;
  font-weight: 700;
  cursor: pointer;
  transition: border-color 120ms ease, background 120ms ease;
}

.filter-btn.active {
  border-color: rgba(255, 255, 255, 0.35);
  background: rgba(255, 255, 255, 0.08);
}

.video-card .video-frame {
  width: 100%;
  aspect-ratio: 16 / 9;
  max-height: 58vh;
  height: 100%;
}

.video-card {
  overflow: visible;
}

.video-grid {
  display: grid;
  grid-template-columns: 1.35fr 1.15fr;
  gap: 10px;
  align-items: stretch;
}

.video-pane {
  width: 100%;
  height: 100%;
}

.event-overlay {
  width: 100%;
  max-height: 58vh;
  height: 100%;
  overflow: auto;
  padding: 0;
  border-radius: 12px;
  background: rgba(12, 12, 12, 0.8);
  border: 1px solid rgba(255, 255, 255, 0.12);
  backdrop-filter: blur(6px);
  box-shadow: 0 18px 38px rgba(0, 0, 0, 0.45);
}

.overlay-header {
  position: sticky;
  top: 0;
  z-index: 1;
  padding: 12px 14px 10px;
  background: linear-gradient(180deg, rgba(12, 12, 12, 0.94) 0%, rgba(12, 12, 12, 0.82) 100%);
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.overlay-list {
  padding: 12px 14px 14px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.event-overlay .event-chip {
  background: rgba(20, 20, 20, 0.75);
}

.event-overlay .event-chip:hover {
  border-color: rgba(255, 255, 255, 0.2);
}

@media (max-width: 1200px) {
  .video-grid {
    grid-template-columns: 1.4fr 1fr;
  }
}

@media (max-width: 960px) {
  .video-grid {
    grid-template-columns: 1fr;
  }

  .event-overlay {
    max-height: none;
  }
}

.event-chip {
  display: flex;
  justify-content: space-between;
  align-items: center;
  width: 100%;
  border: 1px solid rgba(255, 255, 255, 0.04);
  background: linear-gradient(135deg, #0f0f0f, #151515);
  color: var(--text);
  border-radius: 10px;
  padding: 10px 12px;
  cursor: pointer;
  transition: transform 120ms ease, border-color 120ms ease, box-shadow 120ms ease;
}

.event-chip:hover {
  transform: translateY(-2px);
  border-color: rgba(255, 255, 255, 0.12);
  box-shadow: 0 12px 30px rgba(0, 0, 0, 0.45);
}

.event-chip.active {
  border-color: rgba(255, 255, 255, 0.2);
  box-shadow: 0 12px 30px rgba(0, 0, 0, 0.55);
}

.event-block {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.inline-form {
  border: 1px solid rgba(255, 255, 255, 0.1);
  background: rgba(20, 20, 20, 0.8);
  border-radius: 10px;
  padding: 12px;
  box-shadow: 0 14px 30px rgba(0, 0, 0, 0.35);
  animation: fadeDown 140ms ease;
}

.inline-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 12px;
  margin-bottom: 10px;
}

.timestamp-pill {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 8px 10px;
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 10px;
  margin: 8px 0;
}

.inline-actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
}

.inline-error {
  margin: 6px 0 10px;
  padding: 8px 10px;
  border-radius: 10px;
  background: rgba(255, 74, 87, 0.12);
  border: 1px solid rgba(255, 74, 87, 0.2);
  color: #ffb3b9;
  font-weight: 600;
}

@keyframes fadeDown {
  from {
    opacity: 0;
    transform: translateY(-6px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.chip-main {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 2px;
}

.chip-label {
  font-weight: 700;
  font-size: 14px;
}

.chip-sub {
  display: flex;
  gap: 8px;
  align-items: center;
  color: var(--muted);
  font-size: 11px;
}

.chip-code {
  letter-spacing: 0.02em;
  font-weight: 650;
}

.chip-pill {
  padding: 2px 7px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(255, 255, 255, 0.08);
  font-weight: 650;
}

.chip-arrow {
  font-size: 18px;
  font-weight: 800;
}

.chip-offense {
  background: linear-gradient(135deg, #161017, #24182d);
  border-color: rgba(189, 99, 255, 0.25);
}

.chip-defense {
  background: linear-gradient(135deg, #0f141b, #172432);
  border-color: rgba(90, 173, 255, 0.25);
}

.chip-transition {
  background: linear-gradient(135deg, #101a16, #1b2e26);
  border-color: rgba(88, 240, 193, 0.25);
}

.chip-generic {
  background: linear-gradient(135deg, #0f0f0f, #151515);
  border-color: rgba(255, 255, 255, 0.08);
}

.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  width: 100vw;
  height: 100vh;
  background: rgba(0, 0, 0, 0.6);
  display: grid;
  place-items: center;
  padding: 16px;
  z-index: 40;
}

.modal-card {
  width: min(720px, 100%);
  background: var(--panel);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  padding: 18px 20px;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.35);
}

.modal-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 10px;
}

.modal-actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
}

.hero-actions {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.btn.small {
  padding: 8px 10px;
  font-size: 13px;
}
</style>
