<script setup lang="ts">
import { useRoute, useRouter } from '#imports'
import type { Match } from '~/types/match'
import type { MatchEvent, EventTypeOption } from '~/types/event'
import type { Player } from '~/types/player'
import type { SharedReport } from '~/types/report'

definePageMeta({
  layout: 'default'
})

const route = useRoute()
const router = useRouter()
const matchId = route.params.id as string

const { fetchMatch } = useMatches()
const { fetchEvents } = useEvents()
const { fetchPlayers } = usePlayers()
const { listSharedReports, createSharedReport } = useSharedReports()
const { get, post } = useApi()

const loading = ref(true)
const error = ref<string | null>(null)
const shareError = ref<string | null>(null)
const createMessage = ref<string | null>(null)
const creating = ref(false)
const aiLoading = ref(false)
const aiError = ref<string | null>(null)
const aiAnalysis = ref<string | null>(null)

const match = ref<Match | null>(null)
const events = ref<MatchEvent[]>([])
const eventTypes = ref<EventTypeOption[]>([])
const players = ref<Player[]>([])
const sharedReports = ref<SharedReport[]>([])

const eventTypeMap = computed(() => new Map(eventTypes.value.map((t) => [t.id, t])))
const playerMap = computed(() => new Map(players.value.map((p) => [p.id, p])))

const matchReports = computed(() => sharedReports.value.filter((r) => r.matchId === matchId && !r.isRevoked))
const eventsByType = computed(() => {
  const map = new Map<number, { id: number; label: string; total: number; us: number; opp: number }>()
  events.value.forEach((evt) => {
    const label = eventTypeMap.value.get(evt.eventTypeId)?.label ?? `Type #${evt.eventTypeId}`
    if (!map.has(evt.eventTypeId)) map.set(evt.eventTypeId, { id: evt.eventTypeId, label, total: 0, us: 0, opp: 0 })
    const entry = map.get(evt.eventTypeId)!
    entry.total += 1
    if (evt.teamSide === 'US') entry.us += 1
    else entry.opp += 1
  })
  return Array.from(map.values()).sort((a, b) => b.total - a.total)
})

const codeById = computed(() => {
  const map = new Map<number, string>()
  eventTypes.value.forEach((t) => map.set(t.id, t.code))
  return map
})

const countByCode = (code: string, side?: 'US' | 'OPPONENT') =>
  events.value.filter((evt) => codeById.value.get(evt.eventTypeId) === code && (!side || evt.teamSide === side)).length

const goalsUs = computed(() => countByCode('TEAM_GOAL'))
const goalsOpp = computed(() => countByCode('OPPONENT_GOAL'))
const shotsUs = computed(() => countByCode('SHOT', 'US'))
const shotsOpp = computed(() => countByCode('SHOT', 'OPPONENT'))
const bigChancesUs = computed(() => countByCode('BIG_CHANCE', 'US'))
const bigChancesOpp = computed(() => countByCode('BIG_CHANCE', 'OPPONENT'))
const dribbleSuccessUs = computed(() => countByCode('DRIBBLE_SUCCESS', 'US'))
const dribbleFailedUs = computed(() => countByCode('DRIBBLE_FAILED', 'US'))
const forwardPassUs = computed(() => countByCode('PASS_FORWARD', 'US'))
const backwardPassUs = computed(() => countByCode('PASS_BACKWARD', 'US'))
const recoveriesUs = computed(() => countByCode('BALL_RECOVERY', 'US'))
const recoveriesOpp = computed(() => countByCode('BALL_RECOVERY', 'OPPONENT'))
const lossesUs = computed(() => countByCode('BALL_LOST', 'US'))
const lossesOpp = computed(() => countByCode('BALL_LOST', 'OPPONENT'))
const interceptionsUs = computed(() => countByCode('INTERCEPTION', 'US'))
const interceptionsOpp = computed(() => countByCode('INTERCEPTION', 'OPPONENT'))
const blocksUs = computed(() => countByCode('BLOCK', 'US'))
const blocksOpp = computed(() => countByCode('BLOCK', 'OPPONENT'))
const foulsCommittedUs = computed(() => countByCode('FOUL_COMMITTED', 'US'))
const foulsCommittedOpp = computed(() => countByCode('FOUL_COMMITTED', 'OPPONENT'))
const foulsSufferedUs = computed(() => countByCode('FOUL_SUFFERED', 'US'))
const foulsSufferedOpp = computed(() => countByCode('FOUL_SUFFERED', 'OPPONENT'))
const savesUs = computed(() => countByCode('GK_SAVE', 'US'))
const savesOpp = computed(() => countByCode('GK_SAVE', 'OPPONENT'))

const possessionUs = computed(() => {
  const total = recoveriesUs.value + lossesUs.value
  if (!total) return 0
  return Math.round((recoveriesUs.value / total) * 100)
})

const collectiveNarrative = computed(() => {
  const parts: string[] = []
  parts.push(`Score estimé : ${goalsUs.value} - ${goalsOpp.value}. Possession (approx.) ${possessionUs.value}% pour nous.`)
  parts.push(
    `Offensif : ${shotsUs.value} tirs, ${bigChancesUs.value} grosses occasions, ${goalsUs.value} buts. Passe vers l'avant : ${forwardPassUs.value}, passes en retrait : ${backwardPassUs.value}. Dribbles : ${dribbleSuccessUs.value} réussis / ${dribbleFailedUs.value} ratés.`
  )
  parts.push(
    `Défensif : ${interceptionsUs.value} interceptions, ${blocksUs.value} blocs, ${savesUs.value} arrêts. Adversaire : ${shotsOpp.value} tirs, ${bigChancesOpp.value} grosses occasions, ${goalsOpp.value} buts.`
  )
  parts.push(
    `Transitions : récupérations ${recoveriesUs.value}, pertes ${lossesUs.value} (adversaire récupérations ${recoveriesOpp.value}, pertes ${lossesOpp.value}). Discipline : fautes commises ${foulsCommittedUs.value}, fautes subies ${foulsSufferedUs.value}.`
  )
  return parts.join(' ')
})

const playerNarratives = computed(() => {
  const bucket = new Map<string, { player: Player | undefined; events: MatchEvent[] }>()
  events.value.forEach((evt) => {
    if (!evt.playerId) return
    const stored = bucket.get(evt.playerId) || { player: playerMap.value.get(evt.playerId), events: [] }
    stored.events.push(evt)
    bucket.set(evt.playerId, stored)
  })

  return Array.from(bucket.values())
    .filter((row) => !!row.player)
    .map((row) => {
      const mapCount = new Map<string, number>()
      row.events.forEach((evt) => {
        const code = codeById.value.get(evt.eventTypeId) || `TYPE_${evt.eventTypeId}`
        mapCount.set(code, (mapCount.get(code) || 0) + 1)
      })

      const shots = mapCount.get('SHOT') || 0
      const goals = mapCount.get('TEAM_GOAL') || 0
      const dribbles = mapCount.get('DRIBBLE_SUCCESS') || 0
      const recoveries = mapCount.get('BALL_RECOVERY') || 0
      const losses = mapCount.get('BALL_LOST') || 0
      const interceptions = mapCount.get('INTERCEPTION') || 0

      const highlights: string[] = []
      if (goals) highlights.push(`${goals} but(s)`) // brief highlight
      if (shots) highlights.push(`${shots} tir(s)`) 
      if (dribbles) highlights.push(`${dribbles} dribbles réussis`)
      if (recoveries) highlights.push(`${recoveries} récupérations`)
      if (interceptions) highlights.push(`${interceptions} interceptions`)
      if (losses) highlights.push(`${losses} pertes`)

      const top3 = Array.from(mapCount.entries())
        .map(([code, count]) => ({ code, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 3)

      const detail = top3.map((e) => `${e.code} (${e.count})`).join(', ')
      const label = playerLabel(row.player)

      return {
        player: row.player!,
        text: `${label} : ${highlights.join(' · ') || 'participation notée'}, principaux faits : ${detail || '—'}`
      }
    })
    .sort((a, b) => b.text.length - a.text.length)
})

const summaryPayload = computed(() => ({
  matchId,
  score: { us: goalsUs.value, opp: goalsOpp.value },
  possessionUs: possessionUs.value,
  shooting: { us: shotsUs.value, opp: shotsOpp.value, bigChancesUs: bigChancesUs.value, bigChancesOpp: bigChancesOpp.value },
  passes: { forward: forwardPassUs.value, backward: backwardPassUs.value },
  dribbles: { success: dribbleSuccessUs.value, failed: dribbleFailedUs.value },
  defense: {
    interceptions: { us: interceptionsUs.value, opp: interceptionsOpp.value },
    blocks: { us: blocksUs.value, opp: blocksOpp.value },
    saves: { us: savesUs.value, opp: savesOpp.value }
  },
  transitions: {
    recoveries: { us: recoveriesUs.value, opp: recoveriesOpp.value },
    losses: { us: lossesUs.value, opp: lossesOpp.value }
  },
  discipline: {
    foulsCommitted: { us: foulsCommittedUs.value, opp: foulsCommittedOpp.value },
    foulsSuffered: { us: foulsSufferedUs.value, opp: foulsSufferedOpp.value }
  },
  topPlayers: playerNarratives.value.slice(0, 5).map((p) => p.text),
  rawEvents: events.value.map((evt) => ({
    id: evt.id,
    teamSide: evt.teamSide,
    code: codeById.value.get(evt.eventTypeId),
    timestampSec: evt.timestampSec,
    playerId: evt.playerId || null
  }))
}))

const generateAiAnalysis = async () => {
  aiLoading.value = true
  aiError.value = null
  try {
    const res = await post<{ analysis: string }>('/ai/match-report', summaryPayload.value)
    aiAnalysis.value = res.analysis || ''
  } catch (err: any) {
    aiError.value = err?.message ?? 'Impossible de générer l’analyse IA'
  } finally {
    aiLoading.value = false
  }
}

const playerReports = computed(() => {
  const bucket = new Map<string, MatchEvent[]>()
  events.value.forEach((evt) => {
    if (!evt.playerId) return
    const list = bucket.get(evt.playerId) || []
    list.push(evt)
    bucket.set(evt.playerId, list)
  })

  return Array.from(bucket.entries())
    .map(([playerId, evts]) => {
      const player = playerMap.value.get(playerId)
      const byType = new Map<string, number>()
      evts.forEach((evt) => {
        const label = eventTypeMap.value.get(evt.eventTypeId)?.label ?? `Type #${evt.eventTypeId}`
        byType.set(label, (byType.get(label) || 0) + 1)
      })
      const breakdown = Array.from(byType.entries())
        .map(([label, count]) => ({ label, count }))
        .sort((a, b) => b.count - a.count)

      return {
        player,
        total: evts.length,
        breakdown
      }
    })
    .filter((row) => !!row.player)
    .sort((a, b) => b.total - a.total)
})

const matchTitle = computed(() => {
  const base = match.value?.opponentName ? `vs ${match.value.opponentName}` : 'Match'
  if (match.value?.competition) return `${base} · ${match.value.competition}`
  return base
})

const playerLabel = (player?: Player | null) => {
  if (!player) return '—'
  const shirt = player.shirtNumber ? `#${player.shirtNumber} ` : ''
  return `${shirt}${player.firstName} ${player.lastName}`
}

const handleCreateShare = async () => {
  creating.value = true
  shareError.value = null
  createMessage.value = null
  try {
    const created = await createSharedReport({ matchId })
    sharedReports.value.unshift(created)
    createMessage.value = `Lien créé : ${created.publicToken}`
  } catch (err: any) {
    shareError.value = err?.message ?? 'Impossible de générer le lien'
  } finally {
    creating.value = false
  }
}

onMounted(async () => {
  try {
    const [matchData, eventsData, types, roster, reports] = await Promise.all([
      fetchMatch(matchId),
      fetchEvents(matchId),
      get<EventTypeOption[]>('/event-types'),
      fetchPlayers(),
      listSharedReports()
    ])
    match.value = matchData
    events.value = eventsData
    eventTypes.value = types
    players.value = roster
    sharedReports.value = reports
  } catch (err: any) {
    error.value = err?.message ?? 'Impossible de charger le rapport'
  } finally {
    loading.value = false
  }
})
</script>

<template>
  <div class="stack">
    <div class="card hero">
      <div>
        <p class="muted" style="margin: 0 0 6px 0;">Match</p>
        <h1>Rapports du match</h1>
        <p class="subtitle">Vue globale et par joueur pour vos actions taguées.</p>
      </div>
      <div class="hero-actions">
        <NuxtLink class="btn secondary" :to="`/matches/${matchId}/analyze`">Retour analyse</NuxtLink>
        <button class="btn" type="button" :disabled="creating" @click="handleCreateShare">
          {{ creating ? 'Création…' : 'Générer un lien public' }}
        </button>
      </div>
    </div>

    <div v-if="error" class="pill badge-danger">{{ error }}</div>
    <div v-else-if="loading" class="pill">Chargement…</div>
    <div v-else class="stack">
      <section class="card">
        <div class="section-title">Infos match</div>
        <div class="meta-grid">
          <div>
            <div class="label">Titre</div>
            <div class="value">{{ matchTitle }}</div>
          </div>
          <div>
            <div class="label">Compétition</div>
            <div class="value">{{ match?.competition || '—' }}</div>
          </div>
          <div>
            <div class="label">Lieu</div>
            <div class="value">{{ match?.homeAway === 'HOME' ? 'Domicile' : match?.homeAway === 'AWAY' ? 'Extérieur' : '—' }}</div>
          </div>
          <div>
            <div class="label">Vidéo</div>
            <div class="value">{{ match?.videoPath ? 'Disponible' : 'Non disponible' }}</div>
          </div>
          <div>
            <div class="label">Actions taguées</div>
            <div class="value">{{ events.length }}</div>
          </div>
        </div>
      </section>

      <section class="card">
        <div class="section-header">
          <div class="section-title">Liens partagés</div>
          <button class="btn small" type="button" :disabled="creating" @click="handleCreateShare">
            {{ creating ? 'Création…' : 'Nouveau lien' }}
          </button>
        </div>
        <div v-if="!matchReports.length" class="empty">Aucun lien partagé pour ce match.</div>
        <div v-else class="list">
          <div v-for="report in matchReports" :key="report.id" class="list-row">
            <div>
              <div class="label">Token public</div>
              <code class="mono">{{ report.publicToken }}</code>
            </div>
            <div>
              <div class="label">Expiration</div>
              <div class="value">{{ report.expiresAt ? new Date(report.expiresAt).toLocaleString() : 'Aucune' }}</div>
            </div>
          </div>
        </div>
        <div v-if="createMessage" class="pill badge-success" style="margin-top: 10px;">{{ createMessage }}</div>
        <div v-if="shareError" class="pill badge-danger" style="margin-top: 10px;">{{ shareError }}</div>
      </section>

      <section class="card">
        <div class="section-title">Résumé global des actions</div>
        <div v-if="!eventsByType.length" class="empty">Aucune action taguée.</div>
        <div v-else class="table-scroll">
          <table class="table">
            <thead>
              <tr>
                <th>Type</th>
                <th>Total</th>
                <th>Nous</th>
                <th>Adversaire</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="row in eventsByType" :key="row.id">
                <td>{{ row.label }}</td>
                <td>{{ row.total }}</td>
                <td>{{ row.us }}</td>
                <td>{{ row.opp }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section class="card">
        <div class="section-header">
          <div>
            <div class="section-title">Analyse IA</div>
            <p class="muted" style="margin: 2px 0 0 0;">Synthèse tactique générée depuis les statistiques.</p>
          </div>
          <button class="btn" type="button" :disabled="aiLoading" @click="generateAiAnalysis">
            {{ aiLoading ? 'Génération…' : 'Générer via IA' }}
          </button>
        </div>
        <div v-if="aiError" class="pill badge-danger" style="margin-top: 8px;">{{ aiError }}</div>
        <div v-else-if="aiAnalysis" class="narrative" style="margin-top: 10px;">
          {{ aiAnalysis }}
        </div>
        <div v-else class="muted" style="margin-top: 8px;">Cliquez sur "Générer via IA" pour obtenir un rapport rédigé.</div>
      </section>

      <section class="card">
        <div class="section-header">
          <div class="section-title">Rapport collectif (auto)</div>
          <span class="pill ghost">Généré à partir des stats</span>
        </div>
        <p class="muted">Synthèse textuelle basée sur les événements tagués.</p>
        <div class="narrative">
          {{ collectiveNarrative }}
        </div>
      </section>

      <section class="card">
        <div class="section-title">Rapport par joueur</div>
        <div v-if="!playerReports.length" class="empty">Aucun joueur n'a été associé aux actions.</div>
        <div v-else class="stack">
          <div class="table-scroll">
            <table class="table">
              <thead>
                <tr>
                  <th>Joueur</th>
                  <th>Actions</th>
                  <th>Détail</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="row in playerReports" :key="row.player?.id">
                  <td>{{ playerLabel(row.player) }}</td>
                  <td>{{ row.total }}</td>
                  <td>
                    <div class="chips">
                      <span v-for="item in row.breakdown" :key="item.label" class="pill ghost">
                        {{ item.label }} ({{ item.count }})
                      </span>
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <div class="narratives">
            <div v-for="row in playerNarratives" :key="row.player.id" class="narrative-card">
              <div class="label">Synthèse</div>
              <div class="value">{{ row.text }}</div>
            </div>
          </div>
        </div>
      </section>
    </div>
  </div>
</template>

<style scoped>
.meta-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  gap: 10px 16px;
}

.label {
  text-transform: uppercase;
  letter-spacing: 0.05em;
  font-size: 11px;
  color: var(--muted);
}

.value {
  font-weight: 700;
  color: var(--text);
}

.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
}

.list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.list-row {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 10px;
  padding: 12px;
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.02);
}

.mono {
  font-family: "SFMono-Regular", Consolas, "Liberation Mono", Menlo, monospace;
  font-size: 13px;
}

.chips {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
}

.pill.ghost {
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid rgba(255, 255, 255, 0.08);
}

.btn.small {
  padding: 8px 10px;
  font-size: 13px;
}

.narrative {
  padding: 12px;
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.02);
  line-height: 1.6;
}

.narratives {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  gap: 10px;
}

.narrative-card {
  padding: 10px 12px;
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.02);
  line-height: 1.5;
}
</style>
