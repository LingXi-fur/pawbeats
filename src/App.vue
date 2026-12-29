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
import { computed, onMounted, onUnmounted, reactive, ref, watch } from 'vue'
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
  STEPS_COUNT,
  TRACK_IDS,
  type BeatSongState,
  type ScaleId,
  type TrackId,
} from './core/beatModel'
import { useLocale } from './i18n'

const { t, isZh, toggleLocale } = useLocale()

const LOGO_URL = `${import.meta.env.BASE_URL}favicon.svg`
const REPO_URL = 'https://github.com/LingXi-fur/pawbeats'
const DISCUSSIONS_URL = `${REPO_URL}/discussions`
const FEEDBACK_URL = 'https://lingxi-fur.github.io/?app=pawbeats#feedback'
const HUB_URL = 'https://lingxi-fur.github.io/'

function loadInitialSong(): BeatSongState {
  if (typeof window !== 'undefined') {
    const m = window.location.hash.match(/s=([A-Za-z0-9_-]+)/)
    if (m?.[1]) {
      const decoded = decodeSongFromToken(m[1])
      if (decoded) return decoded
    }
  }
  return cloneSong(SONG_PRESETS[0].song)
}

const song = reactive<BeatSongState>(loadInitialSong())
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

function ensureAudioContext(): AudioContext {
  if (!audioCtx) {
    const Ctor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    audioCtx = new Ctor()
    masterGain = audioCtx.createGain()
    masterGain.gain.value = 0.85
    masterGain.connect(audioCtx.destination)
  }
  if (audioCtx.state === 'suspended') {
    void audioCtx.resume()
  }
  return audioCtx
}

const hitTimers: Partial<Record<TrackId, ReturnType<typeof setTimeout>>> = {}
function flashMemberHit(track: TrackId, val: number) {
  activeHits[track] = val
  if (hitTimers[track]) clearTimeout(hitTimers[track])
  hitTimers[track] = setTimeout(() => {
    activeHits[track] = 0
  }, 160)
}

function advanceAndPlayStep() {
  const ctx = ensureAudioContext()
  if (!masterGain) return
  const nextStep = (currentStep.value + 1) % STEPS_COUNT
  currentStep.value = nextStep
  const now = ctx.currentTime + 0.01

  for (const tr of TRACK_IDS) {
    if (song.muted[tr]) continue
    const val = song.grid[tr][nextStep]
    if (val > 0) {
      triggerTrackSound(ctx, masterGain, tr, val, song.scale, now)
      flashMemberHit(tr, val)
    }
  }
}

function startPlayback() {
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
  const member = BAND_MEMBERS.find((m) => m.id === track)!
  const cur = song.grid[track][stepIdx]
  const next = (cur + 1) % (member.maxStepVal + 1)
  song.grid[track][stepIdx] = next

  if (next > 0) {
    const ctx = ensureAudioContext()
    if (masterGain) {
      triggerTrackSound(ctx, masterGain, track, next, song.scale, ctx.currentTime + 0.005)
      flashMemberHit(track, next)
    }
  }
}

function clearPad(track: TrackId, stepIdx: number) {
  song.grid[track][stepIdx] = 0
}

function toggleMuteTrack(track: TrackId) {
  song.muted[track] = !song.muted[track]
  if (!song.muted[track]) {
    const ctx = ensureAudioContext()
    if (masterGain) {
      triggerTrackSound(ctx, masterGain, track, track === 'kick' || track === 'perc' ? 1 : 3, song.scale, ctx.currentTime + 0.005)
      flashMemberHit(track, 3)
    }
  }
}

function loadPreset(presetSong: BeatSongState) {
  const copy = cloneSong(presetSong)
  Object.assign(song, copy)
  if (!isPlaying.value) startPlayback()
}

function applyRandomGroove() {
  const rnd = generateRandomGroove()
  Object.assign(song, rnd)
  if (!isPlaying.value) startPlayback()
}

function clearAllTracks() {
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
    const blob = await renderSongToWavBlob(song, 2)
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    const safe = (song.title || 'PawBeats').replace(/[\\/:*?"<>|\s]+/g, '_')
    a.href = url
    a.download = `${safe}_${song.bpm}BPM.wav`
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1500)
  } finally {
    isExportingWav.value = false
  }
}

async function copyShareLink() {
  const baseUrl = `${window.location.origin}${window.location.pathname}`
  const url = buildSongShareUrl(baseUrl, song)
  try {
    await navigator.clipboard.writeText(url)
    copiedLink.value = true
    setTimeout(() => (copiedLink.value = false), 2200)
  } catch {
    // ignore
  }
}

const activePadCount = computed(() =>
  TRACK_IDS.reduce((sum, id) => sum + song.grid[id].filter((v) => v > 0).length, 0),
)

const tapHistory: number[] = []
function handleTapTempo() {
  const now = performance.now()
  if (tapHistory.length > 0 && now - tapHistory[tapHistory.length - 1] > 2000) {
    tapHistory.length = 0
  }
  tapHistory.push(now)
  const detected = computeTapBpm(tapHistory)
  if (detected !== null) {
    song.bpm = detected
  }
}

// Keyboard Space to play/pause + A/S/D/F/G to jam live Fox Lead pentatonic notes!
function onKeydown(e: KeyboardEvent) {
  const target = e.target as HTMLElement | null
  if (target && (target.tagName === 'INPUT' || target.tagName === 'SELECT')) return
  if (e.code === 'Space') {
    e.preventDefault()
    togglePlayback()
    return
  }
  const jamIdx = ['a', 's', 'd', 'f', 'g'].indexOf(e.key.toLowerCase())
  if (jamIdx >= 0 && !e.repeat) {
    const ctx = ensureAudioContext()
    if (masterGain) {
      triggerTrackSound(ctx, masterGain, 'lead', jamIdx + 1, song.scale, ctx.currentTime + 0.005)
      flashMemberHit('lead', jamIdx + 1)
    }
  }
}

onMounted(() => window.addEventListener('keydown', onKeydown))
onUnmounted(() => {
  window.removeEventListener('keydown', onKeydown)
  stopPlayback()
  if (audioCtx) void audioCtx.close()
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
              <span class="text-[11px] font-bold text-amber-300 bg-amber-500/15 border border-amber-400/30 px-1.5 py-0.5 rounded-md">
                v1.1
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
            {{ copiedLink ? t('已复制神曲链接！', 'Copied Song URL!') : t('分享神曲链接', 'Share Beat URL') }}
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
            class="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-zinc-700 bg-zinc-900 hover:bg-zinc-800 text-xs font-bold text-zinc-200"
          >
            GitHub
            <ExternalLink class="w-3 h-3 text-zinc-400" />
          </a>
        </div>
      </div>
    </header>

    <main class="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      <!-- CONCERT STAGE: 5 Animated Chibi Furry Musicians -->
      <section class="relative rounded-3xl border border-zinc-800 bg-[radial-gradient(ellipse_at_top,#1e1b4b_0%,#090910_72%)] p-5 sm:p-7 space-y-5 overflow-hidden">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div class="flex items-center gap-2.5">
            <Music class="w-5 h-5 text-amber-400" />
            <input
              v-model="song.title"
              type="text"
              maxlength="28"
              class="bg-transparent text-base sm:text-lg font-extrabold text-white focus:outline-none border-b border-transparent focus:border-amber-400"
            />
          </div>
          <span class="text-xs text-zinc-400">
            🎹 {{ t('按 Space 播放/暂停 · 按 A/S/D/F/G 实时即兴弹奏白茶狐旋律！', 'Space = Play/Pause · Keys A/S/D/F/G = Live Fox Lead Jam!') }}
          </span>
        </div>

        <!-- 5 Band Members Grid -->
        <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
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

        <!-- Transport + Presets + WAV Export Bar -->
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
              @click="togglePlayback"
            >
              <Pause v-if="isPlaying" class="w-4 h-4" />
              <Play v-else class="w-4 h-4" />
              {{ isPlaying ? t('暂停演出 (Space)', 'Pause') : t('开演蹦迪！(Space)', 'Play Beat!') }}
            </button>

            <button
              type="button"
              class="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-2xl bg-fuchsia-600 hover:bg-fuchsia-500 text-white text-xs font-extrabold transition cursor-pointer"
              @click="applyRandomGroove"
            >
              <Dices class="w-4 h-4" />
              {{ t('随机洗脑神曲', 'Random Groove') }}
            </button>

            <button
              type="button"
              :disabled="isExportingWav || activePadCount === 0"
              class="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-45 text-white text-xs font-extrabold transition cursor-pointer"
              @click="exportWav"
            >
              <Download class="w-4 h-4" />
              {{ isExportingWav ? t('合成 WAV 中...', 'Rendering WAV...') : t('导出真实 WAV 音频', 'Export WAV BGM') }}
            </button>
          </div>

          <div class="flex flex-wrap items-center gap-3 text-xs">
            <label class="flex items-center gap-2 bg-zinc-900 border border-zinc-800 px-3 py-1.5 rounded-xl">
              <span class="font-bold text-zinc-400">BPM</span>
              <input v-model.number="song.bpm" type="range" min="72" max="160" step="2" class="w-24 accent-amber-400" />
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
              v-model="song.scale"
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
              @click="clearAllTracks"
            >
              <Trash2 class="w-4 h-4" />
            </button>
          </div>
        </div>

        <!-- 4 Instant Catchy Song Presets -->
        <div class="flex flex-wrap items-center gap-2">
          <span class="text-xs font-bold text-zinc-400">{{ t('官方示范曲：', 'Presets:') }}</span>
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
      </section>

      <!-- 5-TRACK x 16-STEP GLOWING BEAT SEQUENCER -->
      <section class="rounded-3xl bg-zinc-950 border border-zinc-800 p-4 sm:p-6 space-y-3 overflow-x-auto">
        <div class="flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-400 pb-1">
          <span class="font-bold text-zinc-200">
            🎛️ {{ t('16 步霓虹节奏编曲台（左键点击切换音高 / K=底鼓 S=军鼓 H=踩镲 C=拍手，右键清除）', '16-Step Neon Sequencer (Click to cycle notes/drums, right-click to clear)') }}
          </span>
          <span class="font-mono text-[11px]">{{ activePadCount }} {{ t('个激活音符', 'active notes') }}</span>
        </div>

        <div class="min-w-[680px] space-y-2.5">
          <!-- Beat Number Ruler -->
          <div class="grid grid-cols-[150px_repeat(16,minmax(0,1fr))] gap-1.5 text-center text-[10px] font-mono text-zinc-500">
            <div />
            <div
              v-for="s in STEPS_COUNT"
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
            class="grid grid-cols-[150px_repeat(16,minmax(0,1fr))] gap-1.5 items-center"
          >
            <button
              type="button"
              class="flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl border text-left transition cursor-pointer"
              :class="song.muted[m.id] ? 'bg-zinc-950 border-zinc-800 opacity-50' : 'bg-zinc-900 border-zinc-800 hover:border-zinc-600'"
              @click="toggleMuteTrack(m.id)"
            >
              <div class="min-w-0">
                <p class="text-xs font-extrabold text-white truncate">{{ m.zhName }}</p>
                <p class="text-[10px] truncate" :style="{ color: m.accentColor }">{{ t(m.roleZh, m.roleEn) }}</p>
              </div>
              <VolumeX v-if="song.muted[m.id]" class="w-3.5 h-3.5 text-zinc-500 shrink-0" />
              <Volume2 v-else class="w-3.5 h-3.5 shrink-0" :style="{ color: m.accentColor }" />
            </button>

            <button
              v-for="(val, sIdx) in song.grid[m.id]"
              :key="`${m.id}-${sIdx}`"
              type="button"
              class="h-10 rounded-xl font-mono text-[11px] font-black transition-all duration-75 cursor-pointer border"
              :class="[
                currentStep === sIdx ? 'ring-2 ring-white/80 scale-[1.04]' : '',
                sIdx % 4 === 0 && val === 0 ? 'bg-zinc-900/90 border-zinc-700/70' : val === 0 ? 'bg-zinc-900/45 border-zinc-800/70 hover:border-zinc-600' : 'border-transparent text-zinc-950 shadow-sm',
              ]"
              :style="
                val > 0
                  ? {
                      backgroundColor: m.accentColor,
                      opacity: song.muted[m.id] ? 0.35 : 0.65 + (val / m.maxStepVal) * 0.35,
                    }
                  : undefined
              "
              @click="cyclePad(m.id, sIdx)"
              @contextmenu.prevent="clearPad(m.id, sIdx)"
            >
              {{ padLabel(m.id, val) }}
            </button>
          </div>
        </div>
      </section>
    </main>

    <!-- Footer -->
    <footer class="border-t border-zinc-800/80 bg-zinc-950/90 mt-6">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-wrap items-center justify-between gap-3 text-xs text-zinc-400">
        <p>
          🎵 <strong class="text-white">PawBeats v1.1</strong> —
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
