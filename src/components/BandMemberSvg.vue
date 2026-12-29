<script setup lang="ts">
import { SHORT_LABELS, type BandMemberMeta } from '../core/beatModel'

import { useLocale } from '../i18n'
const { t } = useLocale()

defineProps<{
  member: BandMemberMeta
  activeHit: boolean
  hitIntensity: number // 1..5
  muted: boolean
}>()

const emit = defineEmits<{
  toggleMute: []
}>()
</script>

<template>
  <button
    type="button"
    class="group relative flex flex-col items-center gap-2 p-3 rounded-3xl border transition-all duration-150 cursor-pointer select-none"
    :class="
      muted
        ? 'bg-zinc-950/60 border-zinc-800/80 opacity-45 hover:opacity-75'
        : activeHit
          ? 'bg-zinc-900/95 border-white/40 shadow-[0_0_28px_rgba(255,255,255,0.12)]'
          : 'bg-zinc-900/70 border-zinc-800 hover:border-zinc-600'
    "
    :aria-pressed="muted"
    :aria-label="[t(member.zhName, member.enName), muted ? t('恢复', 'Unmute') : t('静音', 'Mute')].join(' ')"
    @click="emit('toggleMute')"
  >
    <!-- Neon Beat Halo behind character -->
    <div
      class="pointer-events-none absolute top-4 w-24 h-24 rounded-full blur-2xl transition-opacity duration-150"
      :style="{
        backgroundColor: member.accentColor,
        opacity: muted ? 0 : activeHit ? 0.52 : 0.14,
      }"
    />

    <!-- Floating Musical Note when firing -->
    <span
      class="pointer-events-none absolute -top-2 right-3 text-lg font-black transition-all duration-150"
      :style="{
        color: member.accentColor,
        opacity: !muted && activeHit ? 1 : 0,
        transform: !muted && activeHit ? 'translateY(-10px) scale(1.2)' : 'translateY(4px) scale(0.7)',
      }"
    >
      {{ member.noteSymbol }}
    </span>

    <!-- Animated Chibi Furry SVG -->
    <div
      class="relative w-24 h-24 sm:w-28 sm:h-28 transition-transform duration-100 ease-out"
      :style="{
        transform:
          !muted && activeHit
            ? `translateY(${-6 - hitIntensity * 1.5}px) scale(1.08, 0.94)`
            : 'translateY(0) scale(1, 1)',
      }"
    >
      <svg viewBox="0 0 160 160" class="w-full h-full overflow-visible">
        <!-- SPECIES EARS -->
        <!-- Shiba -->
        <g v-if="member.species === 'shiba'">
          <path d="M40 66 Q30 30 48 24 Q62 22 72 48 Z" :fill="member.furColor" stroke="#18181B" stroke-width="5" stroke-linejoin="round" />
          <path d="M120 66 Q130 30 112 24 Q98 22 88 48 Z" :fill="member.furColor" stroke="#18181B" stroke-width="5" stroke-linejoin="round" />
          <path d="M44 60 Q39 38 50 34 Q58 34 64 50 Z" fill="#FDBA74" />
          <path d="M116 60 Q121 38 110 34 Q102 34 96 50 Z" fill="#FDBA74" />
        </g>

        <!-- Wolf -->
        <g v-else-if="member.species === 'wolf'">
          <path d="M36 68 L28 18 L68 46 Z" :fill="member.furColor" stroke="#18181B" stroke-width="5" stroke-linejoin="round" />
          <path d="M124 68 L132 18 L92 46 Z" :fill="member.furColor" stroke="#18181B" stroke-width="5" stroke-linejoin="round" />
          <path d="M42 60 L37 32 L61 48 Z" fill="#C084FC" />
          <path d="M118 60 L123 32 L99 48 Z" fill="#C084FC" />
        </g>

        <!-- Fox -->
        <g v-else-if="member.species === 'fox'">
          <path d="M38 66 L24 12 L70 46 Z" :fill="member.furColor" stroke="#18181B" stroke-width="5" stroke-linejoin="round" />
          <path d="M122 66 L136 12 L90 46 Z" :fill="member.furColor" stroke="#18181B" stroke-width="5" stroke-linejoin="round" />
          <path d="M42 58 L33 26 L62 48 Z" fill="#F9A8D4" />
          <path d="M118 58 L127 26 L98 48 Z" fill="#F9A8D4" />
        </g>

        <!-- Bunny -->
        <g v-else-if="member.species === 'bunny'">
          <ellipse cx="56" cy="30" rx="13" ry="34" transform="rotate(-12 56 30)" :fill="member.furColor" stroke="#18181B" stroke-width="5" />
          <ellipse cx="56" cy="32" rx="6" ry="22" transform="rotate(-12 56 32)" fill="#F472B6" />
          <ellipse cx="104" cy="30" rx="13" ry="34" transform="rotate(12 104 30)" :fill="member.furColor" stroke="#18181B" stroke-width="5" />
          <ellipse cx="104" cy="32" rx="6" ry="22" transform="rotate(12 104 32)" fill="#F472B6" />
        </g>

        <!-- Dragon -->
        <g v-else>
          <path d="M44 68 L14 54 L26 78 Z" :fill="member.furColor" stroke="#18181B" stroke-width="4.5" stroke-linejoin="round" />
          <path d="M116 68 L146 54 L134 78 Z" :fill="member.furColor" stroke="#18181B" stroke-width="4.5" stroke-linejoin="round" />
          <path d="M56 46 Q46 18 60 12 Q68 28 70 44 Z" fill="#FBBF24" stroke="#18181B" stroke-width="4.5" stroke-linejoin="round" />
          <path d="M104 46 Q114 18 100 12 Q92 28 90 44 Z" fill="#FBBF24" stroke="#18181B" stroke-width="4.5" stroke-linejoin="round" />
        </g>

        <!-- Body & Head -->
        <ellipse cx="80" cy="134" rx="34" ry="22" :fill="member.accentColor" stroke="#18181B" stroke-width="5" />
        <ellipse cx="80" cy="86" rx="48" ry="42" :fill="member.furColor" stroke="#18181B" stroke-width="5" />
        <ellipse cx="80" cy="100" rx="36" ry="24" :fill="member.secondaryColor" />

        <!-- Eyes -->
        <g v-if="muted" stroke="#18181B" stroke-width="4.5" stroke-linecap="round" fill="none">
          <path d="M54 84 L68 84" />
          <path d="M92 84 L106 84" />
        </g>
        <g v-else-if="member.species === 'wolf'">
          <!-- Cool Bassist Shades -->
          <rect x="46" y="72" width="30" height="19" rx="6" fill="#09090B" :stroke="member.accentColor" stroke-width="3" />
          <rect x="84" y="72" width="30" height="19" rx="6" fill="#09090B" :stroke="member.accentColor" stroke-width="3" />
          <line x1="76" y1="80" x2="84" y2="80" :stroke="member.accentColor" stroke-width="3" />
        </g>
        <g v-else-if="activeHit" stroke="#18181B" stroke-width="5" stroke-linecap="round" fill="none">
          <!-- Singing Happy ^ ^ Eyes! -->
          <path d="M52 86 Q61 72 70 86" />
          <path d="M90 86 Q99 72 108 86" />
        </g>
        <g v-else>
          <circle cx="61" cy="82" r="8.5" fill="#18181B" />
          <circle cx="99" cy="82" r="8.5" :fill="member.species === 'fox' ? '#F59E0B' : '#18181B'" />
          <circle cx="64" cy="79" r="3" fill="#FFFFFF" />
          <circle cx="102" cy="79" r="3" fill="#FFFFFF" />
        </g>

        <!-- Blush -->
        <ellipse v-if="!muted" cx="46" cy="96" rx="8" ry="4.5" fill="#FB7185" opacity="0.45" />
        <ellipse v-if="!muted" cx="114" cy="96" rx="8" ry="4.5" fill="#FB7185" opacity="0.45" />

        <!-- Nose -->
        <ellipse cx="80" cy="94" rx="5.5" ry="3.8" fill="#18181B" />

        <!-- Singing Mouth -->
        <ellipse
          v-if="!muted && activeHit"
          cx="80"
          cy="108"
          rx="10"
          :ry="6 + hitIntensity * 1.4"
          fill="#9F1239"
          stroke="#18181B"
          stroke-width="3.5"
        />
        <path
          v-else
          d="M72 104 Q80 112 88 104"
          fill="none"
          stroke="#18181B"
          stroke-width="4"
          stroke-linecap="round"
        />

        <!-- Bouncing Little Paws -->
        <circle
          cx="46"
          :cy="!muted && activeHit ? 124 : 134"
          r="12"
          :fill="member.furColor"
          stroke="#18181B"
          stroke-width="4.5"
        />
        <circle
          cx="114"
          :cy="!muted && activeHit ? 124 : 134"
          r="12"
          :fill="member.furColor"
          stroke="#18181B"
          stroke-width="4.5"
        />
      </svg>
    </div>

    <!-- Label -->
    <div class="text-center leading-tight">
      <p class="text-xs font-extrabold text-white"><span class="long-name">{{ t(member.zhName, member.enName) }}</span><span class="short-name">{{ t(SHORT_LABELS[member.id][0], SHORT_LABELS[member.id][1]) }}</span></p>
      <p class="text-[10px] font-semibold mt-0.5" :style="{ color: muted ? '#71717A' : member.accentColor }">
        <span v-if="muted">{{ t('已静音', 'Muted') }}</span>
        <template v-else><span class="long-name">{{ t(member.roleZh, member.roleEn) }}</span><span class="short-name">{{ t(SHORT_LABELS[member.id][2], SHORT_LABELS[member.id][3]) }}</span></template>
      </p>
    </div>
  </button>
</template>
