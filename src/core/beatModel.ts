export type TrackId = 'kick' | 'bass' | 'lead' | 'arp' | 'perc'

export type ScaleId = 'happy-major' | 'kawaii-jp' | 'dreamy-aurora' | 'cyber-minor'

export const SHORT_LABELS: Record<TrackId, [string, string, string, string]> = {
  kick: ['阿柴', 'Shiba', '鼓手', 'Drums'],
  bass: ['星云狼', 'Wolf', '贝斯', 'Bass'],
  lead: ['白茶狐', 'Fox', '主唱', 'Lead'],
  arp: ['奶糖兔', 'Bunny', '星铃', 'Bells'],
  perc: ['青柠龙', 'Dragon', '节奏', 'Hats'],
}

export interface BandMemberMeta {
  id: TrackId
  species: 'shiba' | 'wolf' | 'fox' | 'bunny' | 'dragon'
  zhName: string
  enName: string
  roleZh: string
  roleEn: string
  furColor: string
  secondaryColor: string
  accentColor: string
  maxStepVal: number // 2 for kick/snare & hat/clap, 5 for 5-note pentatonic tracks
  noteSymbol: string
}

export interface BeatSongState {
  title: string
  bpm: number
  scale: ScaleId
  muted: Record<TrackId, boolean>
  grid: Record<TrackId, number[]>
}

export interface SongPreset {
  id: string
  emoji: string
  zhName: string
  enName: string
  song: BeatSongState
}

export const STEPS_COUNT = 16

export const TRACK_IDS: TrackId[] = ['kick', 'bass', 'lead', 'arp', 'perc']

export const BAND_MEMBERS: BandMemberMeta[] = [
  {
    id: 'kick',
    species: 'shiba',
    zhName: '阿柴鼓手',
    enName: 'Shiba Drums',
    roleZh: '底鼓 / 军鼓',
    roleEn: 'Kick / Snare',
    furColor: '#E59546',
    secondaryColor: '#FFF5E1',
    accentColor: '#F59E0B',
    maxStepVal: 2,
    noteSymbol: '🥁',
  },
  {
    id: 'bass',
    species: 'wolf',
    zhName: '星云狼贝斯',
    enName: 'Wolf Bass',
    roleZh: '低音合成贝斯',
    roleEn: 'Sub-Bass',
    furColor: '#475569',
    secondaryColor: '#CBD5E1',
    accentColor: '#8B5CF6',
    maxStepVal: 5,
    noteSymbol: '⚡',
  },
  {
    id: 'lead',
    species: 'fox',
    zhName: '白茶狐主唱',
    enName: 'Fox Lead',
    roleZh: '五声主旋律',
    roleEn: 'Synth Lead',
    furColor: '#F4F6FA',
    secondaryColor: '#FFFFFF',
    accentColor: '#38BDF8',
    maxStepVal: 5,
    noteSymbol: '♫',
  },
  {
    id: 'arp',
    species: 'bunny',
    zhName: '奶糖兔星铃',
    enName: 'Bunny Bell',
    roleZh: '高音星空铃',
    roleEn: 'Sparkle Arp',
    furColor: '#FFE4EC',
    secondaryColor: '#FFFFFF',
    accentColor: '#F472B6',
    maxStepVal: 5,
    noteSymbol: '✨',
  },
  {
    id: 'perc',
    species: 'dragon',
    zhName: '青柠龙节奏',
    enName: 'Dragon Hats',
    roleZh: '踩镲 / 拍手',
    roleEn: 'Hat / Clap',
    furColor: '#5EEAD4',
    secondaryColor: '#ECFEFF',
    accentColor: '#10B981',
    maxStepVal: 2,
    noteSymbol: '♪',
  },
]

/**
 * Pentatonic scale frequencies (Hz) for Lead (mid-high), Arp (+1 octave), and Bass (-2 octaves).
 * Every single note in these scales harmonizes naturally!
 */
export const SCALE_DEFINITIONS: Record<
  ScaleId,
  { zh: string; en: string; leadHz: [number, number, number, number, number] }
> = {
  'happy-major': {
    zh: '☀️ 元气大调五声',
    en: '☀️ Happy Major Pentatonic',
    leadHz: [523.25, 587.33, 659.25, 783.99, 880.0], // C5 D5 E5 G5 A5
  },
  'kawaii-jp': {
    zh: '🌸 日系轻快和风',
    en: '🌸 Kawaii JP Pentatonic',
    leadHz: [493.88, 554.37, 659.25, 739.99, 880.0], // B4 C#5 E5 F#5 A5
  },
  'dreamy-aurora': {
    zh: '🌌 梦幻极光 Lo-Fi',
    en: '🌌 Dreamy Aurora',
    leadHz: [440.0, 523.25, 587.33, 659.25, 783.99], // A4 C5 D5 E5 G5
  },
  'cyber-minor': {
    zh: '⚡ 赛博暗夜小调',
    en: '⚡ Cyber Minor',
    leadHz: [440.0, 523.25, 587.33, 659.25, 830.61], // A4 C5 D5 E5 G#5
  },
}

export function createEmptyGrid(): Record<TrackId, number[]> {
  return {
    kick: new Array<number>(STEPS_COUNT).fill(0),
    bass: new Array<number>(STEPS_COUNT).fill(0),
    lead: new Array<number>(STEPS_COUNT).fill(0),
    arp: new Array<number>(STEPS_COUNT).fill(0),
    perc: new Array<number>(STEPS_COUNT).fill(0),
  }
}

export const SONG_PRESETS: SongPreset[] = [
  {
    id: 'con-party',
    emoji: '🎪',
    zhName: '兽聚狂欢电音趴',
    enName: 'Con Party Electro',
    song: {
      title: '兽聚狂欢电音趴',
      bpm: 124,
      scale: 'happy-major',
      muted: { kick: false, bass: false, lead: false, arp: false, perc: false },
      grid: {
        kick: [1, 0, 0, 0, 2, 0, 0, 1, 1, 0, 1, 0, 2, 0, 0, 0],
        bass: [1, 0, 1, 0, 3, 0, 0, 0, 4, 0, 4, 0, 5, 0, 3, 0],
        lead: [5, 0, 3, 4, 5, 0, 0, 3, 4, 0, 2, 3, 1, 0, 3, 0],
        arp:  [1, 3, 5, 3, 1, 3, 5, 4, 2, 4, 5, 4, 3, 5, 4, 2],
        perc: [1, 0, 1, 0, 2, 0, 1, 1, 1, 0, 1, 0, 2, 0, 1, 2],
      },
    },
  },
  {
    id: 'lofi-retouch',
    emoji: '☕',
    zhName: '深夜修毛片 Lo-Fi',
    enName: 'Late Night Lo-Fi',
    song: {
      title: '深夜修毛片 Lo-Fi',
      bpm: 88,
      scale: 'dreamy-aurora',
      muted: { kick: false, bass: false, lead: false, arp: false, perc: false },
      grid: {
        kick: [1, 0, 0, 0, 2, 0, 0, 1, 0, 0, 1, 0, 2, 0, 0, 0],
        bass: [1, 0, 0, 0, 0, 0, 3, 0, 4, 0, 0, 0, 2, 0, 0, 0],
        lead: [0, 0, 3, 0, 5, 0, 4, 0, 3, 0, 0, 2, 1, 0, 0, 0],
        arp:  [1, 0, 0, 4, 0, 0, 5, 0, 2, 0, 0, 4, 0, 0, 3, 0],
        perc: [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 1, 1, 0, 1, 0],
      },
    },
  },
  {
    id: 'pixel-quest',
    emoji: '👾',
    zhName: '8-Bit 兽耳大冒险',
    enName: '8-Bit Fursona Quest',
    song: {
      title: '8-Bit 兽耳大冒险',
      bpm: 136,
      scale: 'kawaii-jp',
      muted: { kick: false, bass: false, lead: false, arp: false, perc: false },
      grid: {
        kick: [1, 0, 1, 0, 2, 0, 1, 0, 1, 0, 1, 0, 2, 0, 2, 1],
        bass: [1, 1, 0, 3, 4, 4, 0, 5, 3, 3, 0, 2, 1, 2, 3, 5],
        lead: [1, 3, 5, 0, 4, 3, 2, 0, 3, 5, 4, 3, 5, 0, 3, 1],
        arp:  [5, 0, 5, 0, 4, 0, 4, 0, 3, 0, 5, 0, 5, 4, 3, 2],
        perc: [1, 1, 2, 1, 1, 1, 2, 1, 1, 1, 2, 1, 1, 2, 1, 2],
      },
    },
  },
  {
    id: 'cyber-prowl',
    emoji: '🌌',
    zhName: '赛博霓虹夜巡',
    enName: 'Cyber Neon Prowl',
    song: {
      title: '赛博霓虹夜巡',
      bpm: 116,
      scale: 'cyber-minor',
      muted: { kick: false, bass: false, lead: false, arp: false, perc: false },
      grid: {
        kick: [1, 0, 0, 1, 2, 0, 0, 0, 1, 0, 1, 0, 2, 0, 1, 0],
        bass: [1, 0, 1, 1, 0, 0, 4, 0, 3, 0, 3, 0, 5, 0, 2, 0],
        lead: [5, 0, 0, 4, 3, 0, 5, 0, 2, 0, 0, 3, 4, 0, 1, 0],
        arp:  [1, 2, 3, 5, 1, 2, 3, 5, 2, 3, 4, 5, 3, 4, 5, 4],
        perc: [1, 0, 1, 1, 2, 0, 1, 0, 1, 0, 1, 1, 2, 1, 1, 0],
      },
    },
  },
  {
    id: 'furcon-rave',
    emoji: '🔥',
    zhName: '兽聚电音夜场 Rave',
    enName: 'Furcon Midnight Rave',
    song: {
      title: '兽聚电音夜场 Rave',
      bpm: 132,
      scale: 'cyber-minor',
      muted: { kick: false, bass: false, lead: false, arp: false, perc: false },
      grid: {
        kick: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 2, 1],
        bass: [0, 1, 1, 0, 0, 3, 3, 0, 0, 4, 4, 0, 0, 5, 3, 2],
        lead: [5, 0, 5, 3, 0, 4, 5, 0, 3, 0, 2, 3, 5, 0, 4, 0],
        arp:  [1, 5, 3, 5, 1, 5, 4, 5, 2, 5, 3, 5, 4, 5, 3, 2],
        perc: [0, 0, 1, 0, 2, 0, 1, 1, 0, 0, 1, 0, 2, 1, 1, 2],
      },
    },
  },
  {
    id: 'fluff-lullaby',
    emoji: '🌙',
    zhName: '绒绒晚安八音盒',
    enName: 'Fluffy Lullaby Box',
    song: {
      title: '绒绒晚安八音盒',
      bpm: 84,
      scale: 'kawaii-jp',
      muted: { kick: true, bass: false, lead: false, arp: false, perc: true },
      grid: {
        kick: [1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0],
        bass: [1, 0, 0, 0, 3, 0, 0, 0, 4, 0, 0, 0, 2, 0, 0, 0],
        lead: [5, 0, 3, 0, 4, 0, 2, 0, 3, 0, 1, 0, 2, 0, 0, 0],
        arp:  [1, 0, 3, 0, 5, 0, 3, 0, 2, 0, 4, 0, 5, 0, 3, 0],
        perc: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
      },
    },
  },
]

/**
 * Compute clamped BPM (72..160) from a series of recent tap timestamps in milliseconds.
 */
export function computeTapBpm(timestampsMs: number[]): number | null {
  if (timestampsMs.length < 2) return null
  const recent = timestampsMs.slice(-6)
  let totalDelta = 0
  let count = 0
  for (let i = 1; i < recent.length; i++) {
    const dt = recent[i] - recent[i - 1]
    if (dt >= 250 && dt <= 2000) {
      totalDelta += dt
      count++
    }
  }
  if (count === 0) return null
  const avgMs = totalDelta / count
  const bpm = Math.round(60000 / avgMs)
  return Math.max(60, Math.min(180, bpm))
}

export function cloneSong(song: BeatSongState): BeatSongState {
  return {
    title: song.title,
    bpm: song.bpm,
    scale: song.scale,
    muted: { ...song.muted },
    grid: {
      kick: [...song.grid.kick],
      bass: [...song.grid.bass],
      lead: [...song.grid.lead],
      arp: [...song.grid.arp],
      perc: [...song.grid.perc],
    },
  }
}

/**
 * Generate a musical, catchy randomized groove (structured drum foundation + harmonized pentatonic melody).
 */
export function generateRandomGroove(): BeatSongState {
  const scales: ScaleId[] = ['happy-major', 'kawaii-jp', 'dreamy-aurora', 'cyber-minor']
  const scale = scales[Math.floor(Math.random() * scales.length)]
  const bpm = 96 + Math.floor(Math.random() * 9) * 4

  const grid = createEmptyGrid()
  for (let s = 0; s < STEPS_COUNT; s++) {
    // Solid backbeat foundation
    if (s === 0 || s === 8) grid.kick[s] = 1
    else if (s === 4 || s === 12) grid.kick[s] = 2
    else if (Math.random() < 0.24) grid.kick[s] = Math.random() < 0.75 ? 1 : 2

    if (s % 2 === 0) grid.perc[s] = s === 4 || s === 12 ? 2 : 1
    else if (Math.random() < 0.3) grid.perc[s] = 1

    if (s % 4 === 0 || Math.random() < 0.28) {
      grid.bass[s] = 1 + Math.floor(Math.random() * 5)
    }

    if (Math.random() < 0.5) {
      grid.lead[s] = 1 + Math.floor(Math.random() * 5)
    }

    if (Math.random() < 0.58) {
      grid.arp[s] = 1 + Math.floor(Math.random() * 5)
    }
  }

  return {
    title: '🎲 随机毛毛神曲',
    bpm,
    scale,
    muted: { kick: false, bass: false, lead: false, arp: false, perc: false },
    grid,
  }
}

function toBase64Url(str: string): string {
  const bytes = new TextEncoder().encode(str)
  let bin = ''
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i])
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function fromBase64Url(token: string): string {
  const padded = token.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((token.length + 3) % 4)
  const bin = atob(padded)
  const bytes = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i)
  return new TextDecoder().decode(bytes)
}

/**
 * Compact URL-safe song encoder so users can share custom beats via a single link (#s=...).
 */
export function encodeSongToToken(song: BeatSongState): string {
  const compact = {
    t: song.title.slice(0, 28),
    b: Math.max(60, Math.min(180, Math.round(song.bpm))),
    sc: song.scale,
    m: TRACK_IDS.reduce((mask, id, i) => mask | (Number(song.muted[id]) << i), 0),
    g: TRACK_IDS.map((id) => song.grid[id].join('')),
  }
  return toBase64Url(JSON.stringify(compact))
}

export function decodeSongFromToken(token: string): BeatSongState | null {
  try {
    if (!token || token.length > 2048) return null
    const parsed = JSON.parse(fromBase64Url(token.trim())) as {
      t?: string
      b?: number
      sc?: string
      g?: string[]
      m?: number
    }
    if (!parsed || !Array.isArray(parsed.g) || parsed.g.length !== TRACK_IDS.length) return null

    if (typeof parsed.sc !== 'string' || !Object.prototype.hasOwnProperty.call(SCALE_DEFINITIONS, parsed.sc)) return null
    if (!Number.isFinite(parsed.b) || (parsed.m !== undefined &&
        (!Number.isInteger(parsed.m) || parsed.m < 0 || parsed.m >= (1 << TRACK_IDS.length)))) return null
    const scale = parsed.sc as ScaleId
    const bpm = Math.max(60, Math.min(180, Math.round(parsed.b!)))
    const muted = {} as Record<TrackId, boolean>
    const grid = createEmptyGrid()
    for (const [idx, id] of TRACK_IDS.entries()) {
      const row = parsed.g[idx]
      if (typeof row !== 'string' || row.length !== STEPS_COUNT || !/^\d+$/.test(row)) return null
      const values = Array.from(row, Number)
      if (values.some(v => v > BAND_MEMBERS[idx].maxStepVal)) return null
      grid[id] = values
      muted[id] = !!((parsed.m ?? 0) & (1 << idx))
    }

    return {
      title: typeof parsed.t === 'string' ? parsed.t.slice(0, 28) : '分享的毛毛节拍',
      bpm,
      scale,
      muted,
      grid,
    }
  } catch {
    return null
  }
}

export function buildSongShareUrl(baseUrl: string, song: BeatSongState): string {
  const u = new URL(baseUrl)
  u.hash = `s=${encodeSongToToken(song)}`
  return u.toString()
}
