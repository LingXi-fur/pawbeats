<script setup lang="ts">
import {
  Check,
  Dices,
  Download,
  ExternalLink,
  Globe,
  Link2,
  MessageCircle,
  Music,
  Pause,
  Play,
  Sparkles,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-vue-next'
import { computed, nextTick, onMounted, onUnmounted, reactive, ref, watch } from 'vue'
import BandMemberSvg from './components/BandMemberSvg.vue'
import { renderSongToWavBlob, triggerTrackSound } from './core/audioEngine'
import {
  BAND_MEMBERS,
  buildSongShareUrl,
  cloneSong,
  computeTapBpm,
  createEmptyGrid,
  decodeSongFromToken,
  generateRandomGroove,
  SCALE_DEFINITIONS,
  SONG_PRESETS,
  SHORT_LABELS,
  STEPS_COUNT,
  TRACK_IDS,
  type BeatSongState,
  type ScaleId,
  type TrackId,
} from './core/beatModel'
import { useLocale } from './i18n'
import { createHistory, projectJSON, readProject } from './core/history'

const { t, isZh, toggleLocale } = useLocale()

const LOGO_URL = `${import.meta.env.BASE_URL}favicon.svg`
const REPO_URL = 'https://github.com/LingXi-fur/pawbeats'
const DISCUSSIONS_URL = `${REPO_URL}/discussions`
const FEEDBACK_URL = 'https://lingxi-fur.github.io/?app=pawbeats#feedback'
const HUB_URL = 'https://lingxi-fur.github.io/'

function loadInitialSong(): BeatSongState {
  if (typeof window !== 'undefined') {
    const token = new URLSearchParams(window.location.hash.slice(1)).get('s')
    if (token) {
      const decoded = decodeSongFromToken(token)
      if (decoded) return decoded
    }
  }
  return cloneSong(SONG_PRESETS[0].song)
}

const song = reactive<BeatSongState>(loadInitialSong())
const edits = createHistory(song)
const erase = ref(false)
const silent = ref(new URLSearchParams(location.search).get('practice') === '1')
const message = ref('')
const fallbackLink = ref('')
const filePicker = ref<HTMLInputElement>()
const incoming = ref<BeatSongState | null>(null)
const pageSize = ref(16)
const pageIndex = ref(0)
const pages = computed(() => STEPS_COUNT / pageSize.value)
const stepRange = computed(() =>
  Array.from({length: pageSize.value}, (_, i) => i + pageIndex.value * pageSize.value),
)
function updatePageSize() {
  const next = window.innerWidth < 520 ? 4 : window.innerWidth < 900 ? 8 : 16
  pageIndex.value = Math.floor(pageIndex.value * pageSize.value / next)
  pageSize.value = next
}

function changeTitle(event: Event) {
  edits.remember('title')
  song.title = (event.target as HTMLInputElement).value.slice(0, 28)
}
function changeBpm(event: Event) {
  edits.remember('tempo')
  song.bpm = (event.target as HTMLInputElement).valueAsNumber
}
function changeScale(event: Event) {
  edits.remember()
  song.scale = (event.target as HTMLSelectElement).value as ScaleId
}
const isPlaying = ref(false)
const currentStep = ref(-1)
const copiedLink = ref(false)
const isExportingWav = ref(false)
const activeHits = reactive<Record<TrackId, number>>({
  kick: 0,
  bass: 0,
  lead: 0,
  arp: 0,
  perc: 0,
})

const scaleEntries = Object.entries(SCALE_DEFINITIONS) as Array<
  [ScaleId, (typeof SCALE_DEFINITIONS)[ScaleId]]
>

let audioCtx: AudioContext | null = null
let masterGain: GainNode | null = null
let stepTimer: ReturnType<typeof setInterval> | null = null

let idleAudioTimer: ReturnType<typeof setTimeout> | undefined
function releaseAudio() {
  clearTimeout(idleAudioTimer)
  masterGain?.disconnect()
  masterGain = null
  const ctx = audioCtx
  audioCtx = null
  if (ctx && ctx.state !== 'closed') void ctx.close().catch(() => {})
}
function audioUnavailable() {
  silent.value = true
  releaseAudio()
  message.value = t('声音不可用，已切到无声排练。', 'Audio unavailable. Switched to silent practice.')
}
function ensureAudioContext(): AudioContext | null {
  if (silent.value || document.hidden) return null
  try {
    if (!audioCtx) {
      const Ctor = window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
      audioCtx = new Ctor()
      masterGain = audioCtx.createGain()
      masterGain.gain.value = 0.85
      masterGain.connect(audioCtx.destination)
    }
    const ctx = audioCtx
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => { if (ctx === audioCtx) audioUnavailable() })
    }
    return ctx
  } catch {
    audioUnavailable()
    return null
  }
}
function toggleSilent() {
  silent.value = !silent.value
  message.value = ''
  if (silent.value) releaseAudio()
  else if (isPlaying.value) ensureAudioContext()
}

const hitTimers: Partial<Record<TrackId, ReturnType<typeof setTimeout>>> = {}
function flashMemberHit(track: TrackId, val: number) {
  activeHits[track] = val
  if (hitTimers[track]) clearTimeout(hitTimers[track])
  hitTimers[track] = setTimeout(() => {
    activeHits[track] = 0
  }, 160)
}

function preview(track: TrackId, val: number) {
  if (song.muted[track] || document.hidden) return
  flashMemberHit(track, val)
  const ctx = ensureAudioContext()
  if (!ctx || !masterGain) return
  triggerTrackSound(ctx, masterGain, track, val, song.scale, ctx.currentTime + 0.005)
  if (!isPlaying.value) {
    clearTimeout(idleAudioTimer)
    idleAudioTimer = setTimeout(releaseAudio, 2200)
  }
}
function advanceAndPlayStep() {
  if (document.hidden) return stopPlayback()
  const nextStep = (currentStep.value + 1) % STEPS_COUNT
  currentStep.value = nextStep
  for (const tr of TRACK_IDS) {
    if (song.muted[tr]) continue
    const val = song.grid[tr][nextStep]
    if (val > 0) {
      if (audioCtx && masterGain) {
        triggerTrackSound(audioCtx, masterGain, tr, val, song.scale, audioCtx.currentTime + 0.01)
      }
      flashMemberHit(tr, val)
    }
  }
}

function startPlayback() {
  if (document.hidden) return
  clearTimeout(idleAudioTimer)
  ensureAudioContext()
  if (stepTimer) clearInterval(stepTimer)
  isPlaying.value = true
  currentStep.value = -1
  advanceAndPlayStep()
  const stepMs = (60 / song.bpm / 4) * 1000
  stepTimer = setInterval(advanceAndPlayStep, stepMs)
}

function stopPlayback() {
  isPlaying.value = false
  if (stepTimer) {
    clearInterval(stepTimer)
    stepTimer = null
  }
  currentStep.value = -1
  releaseAudio()
  for (const track of TRACK_IDS) {
    clearTimeout(hitTimers[track])
    activeHits[track] = 0
  }
}

function togglePlayback() {
  if (isPlaying.value) stopPlayback()
  else startPlayback()
}

// Resync interval smoothly whenever BPM changes during playback
watch(
  () => song.bpm,
  () => {
    if (isPlaying.value) {
      if (stepTimer) clearInterval(stepTimer)
      const stepMs = (60 / song.bpm / 4) * 1000
      stepTimer = setInterval(advanceAndPlayStep, stepMs)
    }
  },
)

function cyclePad(track: TrackId, stepIdx: number) {
  if (erase.value) return clearPad(track, stepIdx)
  edits.remember()
  const member = BAND_MEMBERS.find((m) => m.id === track)!
  const cur = song.grid[track][stepIdx]
  const next = (cur + 1) % (member.maxStepVal + 1)
  song.grid[track][stepIdx] = next

  if (next > 0) preview(track, next)
}

function clearPad(track: TrackId, stepIdx: number) {
  if (!song.grid[track][stepIdx]) return
  edits.remember()
  song.grid[track][stepIdx] = 0
}
function toggleMuteTrack(track: TrackId) {
  edits.remember()
  song.muted[track] = !song.muted[track]
  if (!song.muted[track]) preview(track, track === 'kick' || track === 'perc' ? 1 : 3)
}
function loadPreset(presetSong: BeatSongState) {
  edits.remember()
  Object.assign(song, cloneSong(presetSong))
  if (!isPlaying.value) startPlayback()
}
function applyRandomGroove() {
  loadPreset(generateRandomGroove())
}
function clearAllTracks() {
  if (!activePadCount.value) return
  edits.remember()
  stopPlayback()
  song.grid = createEmptyGrid()
}

function padLabel(track: TrackId, val: number): string {
  if (val === 0) return ''
  if (track === 'kick') return val === 1 ? 'K' : 'S'
  if (track === 'perc') return val === 1 ? 'H' : 'C'
  return ['Do', 'Re', 'Mi', 'So', 'La'][val - 1] || String(val)
}

async function exportWav() {
  if (isExportingWav.value) return
  isExportingWav.value = true
  try {
    const snapshot = cloneSong(song)
    const blob = await renderSongToWavBlob(snapshot, 2)
    saveFile(blob, fileName(snapshot.title) + '_' + snapshot.bpm + 'BPM.wav')
  } catch {
    message.value = t('此浏览器暂时无法导出 WAV，可以先保存工程。', 'WAV export failed. Save the project instead.')
  } finally {
    isExportingWav.value = false
  }
}

function fileName(title: string) {
  return (title || 'PawBeats').replace(/[\\/:*?"<>|\s]+/g, '_')
}
function saveFile(blob: Blob, name: string) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1500)
}
function backup() {
  saveFile(new Blob([projectJSON(song)], { type: 'application/json' }), fileName(song.title) + '.pawbeats.json')
}

let readSerial = 0
async function openFile(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file) return
  const id = ++readSerial
  incoming.value = null
  message.value = ''
  let project: BeatSongState | null = null
  if (file.size <= 4096) {
    try { project = readProject(await file.text()) } catch { /* error shown below */ }
  }
  if (id !== readSerial) return
  if (!project) {
    message.value = t('文件无效，请选用保存的 .pawbeats.json 工程。当前内容未改变。', 'Invalid .pawbeats.json file. Kept current project.')
    return
  }
  incoming.value = project
}
function confirmOpen() {
  if (!incoming.value) return
  stopPlayback()
  edits.remember()
  Object.assign(song, cloneSong(incoming.value))
  incoming.value = null
  pageIndex.value = 0
  message.value = t('已打开，可撤销。', 'Opened. Undo is available.')
}
let copyTimer: ReturnType<typeof setTimeout> | undefined
async function copyShareLink() {
  const url = new URL(window.location.pathname, window.location.origin)
  if (silent.value) url.searchParams.set('practice', '1')
  const link = buildSongShareUrl(url.toString(), song)
  fallbackLink.value = ''
  try {
    await navigator.clipboard.writeText(link)
    copiedLink.value = true
    clearTimeout(copyTimer)
    copyTimer = setTimeout(() => (copiedLink.value = false), 2200)
  } catch {
    fallbackLink.value = link
    await nextTick()
    copyField.value?.focus()
  }
}
const copyField = ref<HTMLInputElement>()
watch(() => [song.title, song.bpm, song.scale, song.grid, song.muted, silent.value], () => {
  copiedLink.value = false
  fallbackLink.value = ''
}, {deep: true})

const activePadCount = computed(() =>
  TRACK_IDS.reduce((sum, id) => sum + song.grid[id].filter((v) => v > 0).length, 0),
)

const tapHistory: number[] = []
function handleTapTempo() {
  const now = performance.now()
  if (tapHistory.length > 0 && now - tapHistory[tapHistory.length - 1] > 2000) {
    edits.finish()
    tapHistory.length = 0
  }
  tapHistory.push(now)
  if (tapHistory.length > 6) tapHistory.shift()
  const detected = computeTapBpm(tapHistory)
  if (detected !== null && song.bpm !== detected) {
    edits.remember('tap')
    song.bpm = detected
  }
}

// Keyboard Space to play/pause + A/S/D/F/G to jam live Fox Lead pentatonic notes!
function onKeydown(e: KeyboardEvent) {
  const target = e.target as HTMLElement | null
  if (e.defaultPrevented || e.isComposing || e.altKey || target?.isContentEditable ||
      target?.closest('input, select, textarea')) return
  const key = e.key.toLowerCase()
  if (e.ctrlKey || e.metaKey) {
    if (key === 'z' || key === 'y') {
      e.preventDefault()
      if (key === 'y' || e.shiftKey) edits.redo()
      else edits.undo()
    }
    return
  }
  if (e.code === 'Space') {
    if (target?.closest('button, a')) return
    e.preventDefault()
    if (!e.repeat) togglePlayback()
    return
  }
  const jamIdx = ['a', 's', 'd', 'f', 'g'].indexOf(key)
  if (jamIdx >= 0 && !e.repeat) preview('lead', jamIdx + 1)
}

function onVisibility() {
  if (document.hidden) stopPlayback()
}
onMounted(() => {
  updatePageSize()
  window.addEventListener('resize', updatePageSize)
  window.addEventListener('keydown', onKeydown)
  window.addEventListener('pagehide', stopPlayback)
  document.addEventListener('visibilitychange', onVisibility)
})
onUnmounted(() => {
  window.removeEventListener('resize', updatePageSize)
  window.removeEventListener('keydown', onKeydown)
  window.removeEventListener('pagehide', stopPlayback)
  document.removeEventListener('visibilitychange', onVisibility)
  clearTimeout(copyTimer)
  stopPlayback()
})
</script>

<template>
  <div class="min-h-screen flex flex-col bg-[#090910] text-zinc-100">
    <!-- Top Header -->
    <header class="sticky top-0 z-30 border-b border-zinc-800/80 bg-zinc-950/90 backdrop-blur-md">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
        <div class="flex items-center gap-2.5">
          <img :src="LOGO_URL" alt="PawBeats" class="w-9 h-9 rounded-xl shadow-xs" />
          <div class="leading-tight">
            <div class="flex items-center gap-1.5">
              <span class="font-extrabold text-base tracking-tight text-white">PawBeats</span>
              <span class="hidden sm:inline text-[11px] font-bold text-amber-300 bg-amber-500/15 border border-amber-400/30 px-1.5 py-0.5 rounded-md">
                v1.2
              </span>
            </div>
            <p class="text-[11px] text-zinc-400 hidden sm:block">
              {{ t('毛毛节奏乐队 · 五声音阶怎么点都好听的 Furry 互动编曲盒', 'Interactive Furry Beatbox & Pentatonic Music Sequencer') }}
            </p>
          </div>
        </div>

        <div class="flex items-center gap-2">
          <button
            type="button"
            class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-zinc-950 text-xs font-extrabold transition cursor-pointer"
            @click="copyShareLink"
          >
            <Check v-if="copiedLink" class="w-3.5 h-3.5" />
            <Link2 v-else class="w-3.5 h-3.5" />
            {{ copiedLink ? t('已复制', 'Copied') : t('复制链接', 'Share') }}
          </button>

          <button
            type="button"
            class="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-zinc-700 bg-zinc-900 hover:bg-zinc-800 text-xs font-bold text-zinc-200 cursor-pointer"
            @click="toggleLocale"
          >
            <Globe class="w-3.5 h-3.5 text-zinc-400" />
            {{ isZh ? 'EN' : '中文' }}
          </button>

          <a
            :href="REPO_URL"
            target="_blank"
            rel="noopener noreferrer"
            class="hidden md:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-zinc-700 bg-zinc-900 hover:bg-zinc-800 text-xs font-bold text-zinc-200"
          >
            GitHub
            <ExternalLink class="w-3 h-3 text-zinc-400" />
          </a>
        </div>
      </div>
    </header>
    <label v-if="fallbackLink" class="sticky top-16 flex items-center bg-zinc-900 p-3 gap-2 text-xs z-20">
      {{ t('手工复制', 'Copy manually') }}
      <input ref="copyField" readonly :value="fallbackLink" class="min-w-0 flex-1 px-2 py-1 border rounded"
        @focus="copyField?.select()" @click="copyField?.select()" />
    </label>
    <main class="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 lg:px-8 py-4 space-y-4">
      <!-- CONCERT STAGE: 5 Animated Chibi Furry Musicians -->
      <section class="relative rounded-3xl border border-zinc-800 bg-[radial-gradient(ellipse_at_top,#1e1b4b_0%,#090910_72%)] p-3 sm:p-7 space-y-4 overflow-hidden">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div class="flex min-w-0 items-center gap-2.5">
            <Music class="w-5 h-5 text-amber-400" />
            <input
              :aria-label="t('作品名称', 'Title')" :value="song.title" @input="changeTitle" @blur="edits.finish" @change="edits.finish"
              type="text"
              maxlength="28"
              class="min-w-0 bg-transparent text-base sm:text-lg font-extrabold text-white focus:outline-none border-b border-transparent focus:border-amber-400"
            />
          </div>
          <span class="text-xs text-zinc-400 hidden lg:block">
            🎹 {{ t('按 Space 播放/暂停 · 按 A/S/D/F/G 实时即兴弹奏白茶狐旋律！', 'Space = Play/Pause · Keys A/S/D/F/G = Live Fox Lead Jam!') }}
          </span>
        </div>

        <!-- 5 Band Members Grid -->
        <div class="players grid grid-cols-5 gap-1 sm:gap-3">
          <BandMemberSvg
            v-for="m in BAND_MEMBERS"
            :key="m.id"
            :member="m"
            :active-hit="activeHits[m.id] > 0"
            :hit-intensity="activeHits[m.id] || 1"
            :muted="song.muted[m.id]"
            @toggle-mute="toggleMuteTrack(m.id)"
          />
        </div>

        <div class="practice flex flex-wrap items-center gap-2">
          <button id="silent" type="button" :aria-pressed="silent" @click="toggleSilent">
            <VolumeX v-if="silent" class="size-4" /><Volume2 v-else class="size-4" />
            {{ silent ? t('无声排练中', 'Silent practice on') : t('无声排练', 'Silent practice') }}
          </button>
          <div class="flex gap-1 flex-1" aria-hidden="true">
            <span v-for="n in 4" :key="n" class="beat" :class="{lit: Math.floor(currentStep / 4) === n - 1}">{{ n }}</span>
          </div>
          <span id="stepPosition" class="font-mono text-xs text-zinc-300">{{ currentStep + 1 }}/16</span>
        </div>
        <div class="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-zinc-800/80">
          <div class="flex flex-wrap items-center gap-2">
            <button
              type="button"
              class="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl font-black text-sm shadow-lg transition cursor-pointer"
              :class="
                isPlaying
                  ? 'bg-rose-500 hover:bg-rose-400 text-white'
                  : 'bg-amber-500 hover:bg-amber-400 text-zinc-950'
              "
              id="play" :aria-pressed="isPlaying" @click="togglePlayback"
            >
              <Pause v-if="isPlaying" class="w-4 h-4" />
              <Play v-else class="w-4 h-4" />
              {{ isPlaying ? t('暂停', 'Pause') : silent ? t('开始排练', 'Practice') : t('开演', 'Play') }}
            </button>

            <button
              type="button"
              class="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-2xl bg-fuchsia-600 hover:bg-fuchsia-500 text-white text-xs font-extrabold transition cursor-pointer"
              @click="applyRandomGroove"
            >
              <Dices class="w-4 h-4" />
              {{ t('随机', 'Shuffle') }}
            </button>

            <button
              type="button"
              :disabled="isExportingWav || activePadCount === 0"
              class="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-45 text-white text-xs font-extrabold transition cursor-pointer"
              @click="exportWav"
            >
              <Download class="w-4 h-4" />
              {{ isExportingWav ? t('合成中…', 'Rendering…') : t('导出 WAV', 'Save WAV') }}
            </button>
          </div>

          <div class="flex flex-wrap items-center gap-3 text-xs">
            <label class="flex items-center gap-2 bg-zinc-900 border border-zinc-800 px-3 py-1.5 rounded-xl">
              <span class="font-bold text-zinc-400">BPM</span>
              <input :value="song.bpm" @input="changeBpm" @change="edits.finish" @blur="edits.finish"
                type="range" min="60" max="180" step="1" class="w-24 accent-amber-400" />
              <span class="font-mono font-extrabold text-amber-300 w-8">{{ song.bpm }}</span>
            </label>

            <button
              type="button"
              class="px-2.5 py-2 rounded-xl bg-zinc-900 border border-zinc-800 hover:border-amber-400 text-xs font-extrabold text-amber-300 cursor-pointer active:scale-95 transition"
              :title="t('连续点击按节拍自动测算 BPM', 'Tap repeatedly to set BPM')"
              @click="handleTapTempo"
            >
              🥁 {{ t('Tap 测速', 'Tap BPM') }}
            </button>

            <select
              :value="song.scale" @change="changeScale" :aria-label="t('音阶', 'Scale')"
              class="px-3 py-2 rounded-xl bg-zinc-900 border border-zinc-800 text-xs font-bold text-zinc-200 focus:outline-none cursor-pointer"
            >
              <option v-for="[key, meta] in scaleEntries" :key="key" :value="key">
                {{ t(meta.zh, meta.en) }}
              </option>
            </select>

            <button
              type="button"
              class="p-2 rounded-xl bg-zinc-900 border border-zinc-800 hover:border-rose-500 text-zinc-400 hover:text-rose-400 transition cursor-pointer"
              :title="t('清空全部音符', 'Clear grid')"
              id="clearAll" :disabled="!activePadCount" @click="clearAllTracks"
            >
              <Trash2 class="w-4 h-4" />
            </button>
          </div>
        </div>

        <details>
          <summary class="cursor-pointer text-xs font-bold text-zinc-300">{{ t('展开示范曲', 'Song presets') }}</summary>
          <div class="flex flex-wrap items-center gap-2 pt-2">
          <button
            v-for="p in SONG_PRESETS"
            :key="p.id"
            type="button"
            class="px-3 py-1.5 rounded-xl bg-zinc-900/90 hover:bg-zinc-800 border border-zinc-800 hover:border-amber-400/60 text-xs font-bold text-zinc-200 transition cursor-pointer"
            @click="loadPreset(p.song)"
          >
            {{ p.emoji }} {{ t(p.zhName, p.enName) }}
          </button>
          </div>
        </details>
      </section>

      <!-- 5-TRACK x 16-STEP GLOWING BEAT SEQUENCER -->
      <section class="rounded-3xl bg-zinc-950 border border-zinc-800 p-3 sm:p-6 space-y-3">
        <div class="edit-bar">
          <button type="button" id="undo" :disabled="!edits.past.length" @click="edits.undo">{{ t('撤销', 'Undo') }}</button>
          <button type="button" id="redo" :disabled="!edits.future.length" @click="edits.redo">{{ t('重做', 'Redo') }}</button>
          <button type="button" id="eraser" :aria-pressed="erase" @click="erase = !erase">{{ erase ? t('擦除中', 'Erasing') : t('橡皮擦', 'Eraser') }}</button>
          <button type="button" id="save" @click="backup">{{ t('保存工程', 'Save file') }}</button>
          <button type="button" id="load" @click="filePicker?.click()">{{ t('打开', 'Open') }}</button>
          <input hidden ref="filePicker" type="file" accept="application/json,.json" @change="openFile"/>
        </div>
        <p role="status" class="text-xs text-amber-300 empty:hidden">{{ message }}</p>
        <div v-if="incoming" class="edit-bar bg-zinc-900 p-2 rounded-xl text-xs">
          <strong>{{ incoming.title || t('无标题', 'Untitled') }} · {{ incoming.bpm }} BPM</strong>
          <button type="button" id="restore" @click="confirmOpen">{{ t('替换当前工程', 'Replace current') }}</button>
          <button type="button" id="dismiss" @click="incoming = null">{{ t('取消', 'Cancel') }}</button>
        </div>
        <div class="flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-400 pb-1">
          <span class="font-bold text-zinc-200">
            {{ erase ? t('点格子清除，再点橡皮擦退出。', 'Tap pads to erase. Tap Eraser again to exit.') :
              t('点格子切换音符，点左侧轨道静音。', 'Tap to cycle. Tap a track to mute.') }}
          </span>
          <span class="font-mono text-[11px]">{{ activePadCount }} {{ t('个激活音符', 'active notes') }}</span>
        </div>

        <nav class="edit-bar" v-if="pages > 1" :aria-label="t('选择步数区间', 'Steps')">
          <button v-for="n in pages" :key="n" :aria-pressed="pageIndex === n - 1"
            :class="{playing: Math.floor(currentStep / pageSize) === n - 1}" @click="pageIndex = n - 1">
            {{ (n-1) * pageSize + 1 }}–{{ n * pageSize }}
          </button>
        </nav>
        <div class="space-y-2.5" :style="{'--columns':pageSize}" id="pads">
          <!-- Beat Number Ruler -->
          <div class="pad-row text-center text-[10px] font-mono text-zinc-500">
            <div />
            <div
              v-for="s in stepRange.map(i => i + 1)"
              :key="`h-${s}`"
              class="py-0.5 rounded-md font-bold"
              :class="currentStep === s - 1 ? 'bg-amber-400 text-zinc-950' : (s - 1) % 4 === 0 ? 'text-zinc-300' : ''"
            >
              {{ s }}
            </div>
          </div>

          <!-- 5 Track Rows -->
          <div
            v-for="m in BAND_MEMBERS"
            :key="m.id"
            class="pad-row items-center"
          >
            <button
              type="button"
              class="flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl border text-left transition cursor-pointer"
              :class="song.muted[m.id] ? 'bg-zinc-950 border-zinc-800 opacity-50' : 'bg-zinc-900 border-zinc-800 hover:border-zinc-600'"
              :aria-pressed="song.muted[m.id]" :data-mute="m.id" @click="toggleMuteTrack(m.id)"
            >
              <div class="min-w-0">
                <p class="text-xs font-extrabold text-white truncate"><span class="long-name">{{ t(m.zhName, m.enName) }}</span><span class="short-name">{{ t(SHORT_LABELS[m.id][0], SHORT_LABELS[m.id][1]) }}</span></p>
                <p class="text-[10px] truncate" :style="{ color: m.accentColor }"><span class="long-name">{{ t(m.roleZh, m.roleEn) }}</span><span class="short-name">{{ t(SHORT_LABELS[m.id][2], SHORT_LABELS[m.id][3]) }}</span></p>
              </div>
              <VolumeX v-if="song.muted[m.id]" class="w-3.5 h-3.5 text-zinc-500 shrink-0" />
              <Volume2 v-else class="w-3.5 h-3.5 shrink-0" :style="{ color: m.accentColor }" />
            </button>

            <button
              v-for="sIdx in stepRange"
              :key="`${m.id}-${sIdx}`"
              type="button" :data-pad="m.id + '-' + sIdx"
              :aria-label="[t(m.roleZh, m.roleEn), sIdx + 1, padLabel(m.id, song.grid[m.id][sIdx]) || t('空', 'empty')].join(' ')"
              class="h-11 rounded-xl font-mono text-[11px] font-black transition-colors duration-75 cursor-pointer border"
              :class="[
                currentStep === sIdx ? 'ring-2 ring-white/80 scale-[1.04]' : '',
                sIdx % 4 === 0 && song.grid[m.id][sIdx] === 0 ? 'bg-zinc-900/90 border-zinc-700/70' : song.grid[m.id][sIdx] === 0 ? 'bg-zinc-900/45 border-zinc-800/70 hover:border-zinc-600' : 'border-transparent text-zinc-950 shadow-sm',
              ]"
              :style="
                song.grid[m.id][sIdx] > 0
                  ? {
                      backgroundColor: m.accentColor,
                      opacity: song.muted[m.id] ? 0.35 : 0.65 + (song.grid[m.id][sIdx] / m.maxStepVal) * 0.35,
                    }
                  : undefined
              "
              @click="cyclePad(m.id, sIdx)"
              @contextmenu.prevent="clearPad(m.id, sIdx)"
            >
              {{ padLabel(m.id, song.grid[m.id][sIdx]) }}
            </button>
          </div>
        </div>
      </section>
    </main>

    <!-- Footer -->
    <footer class="border-t border-zinc-800/80 bg-zinc-950/90 mt-6">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-wrap items-center justify-between gap-3 text-xs text-zinc-400">
        <p>
          🎵 <strong class="text-white">PawBeats v1.2</strong> —
          {{ t('免费开源 · MIT License · 100% 浏览器纯 Web Audio 合成与 WAV 导出', 'Free & Open Source · MIT · Pure Web Audio Synthesis & WAV Export') }}
        </p>
        <div class="flex flex-wrap items-center gap-3">
          <a :href="FEEDBACK_URL" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-1 font-bold text-amber-400 hover:underline">
            <Sparkles class="w-3.5 h-3.5" />
            {{ t('反馈 / 许愿新乐手', 'Feedback / Request') }}
          </a>
          <span class="text-zinc-700">·</span>
          <a :href="DISCUSSIONS_URL" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-1 hover:text-white">
            <MessageCircle class="w-3.5 h-3.5" />
            {{ t('神曲晒歌区', 'Discussions') }}
          </a>
          <span class="text-zinc-700">·</span>
          <a :href="HUB_URL" target="_blank" rel="noopener noreferrer" class="hover:text-amber-300">
            🐾 {{ t('全部 Furry 开源总站', 'All Furry Apps Hub') }}
          </a>
        </div>
      </div>
    </footer>
  </div>
</template>
