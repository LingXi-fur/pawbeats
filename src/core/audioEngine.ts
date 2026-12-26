import {
  SCALE_DEFINITIONS,
  STEPS_COUNT,
  type BeatSongState,
  type ScaleId,
  type TrackId,
} from './beatModel'

function createNoiseBuffer(ctx: BaseAudioContext, durationSec: number): AudioBuffer {
  const len = Math.max(1, Math.floor(ctx.sampleRate * durationSec))
  const buf = ctx.createBuffer(1, len, ctx.sampleRate)
  const data = buf.getChannelData(0)
  for (let i = 0; i < len; i++) {
    data[i] = Math.random() * 2 - 1
  }
  return buf
}

export function triggerTrackSound(
  ctx: BaseAudioContext,
  dest: AudioNode,
  track: TrackId,
  stepVal: number,
  scale: ScaleId,
  when: number,
): void {
  if (stepVal <= 0) return
  const freqs = SCALE_DEFINITIONS[scale].leadHz

  if (track === 'kick') {
    if (stepVal === 1) {
      // Punchy 808 Kick
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(150, when)
      osc.frequency.exponentialRampToValueAtTime(42, when + 0.14)
      gain.gain.setValueAtTime(0.65, when)
      gain.gain.exponentialRampToValueAtTime(0.001, when + 0.22)
      osc.connect(gain)
      gain.connect(dest)
      osc.start(when)
      osc.stop(when + 0.24)
    } else {
      // Crisp Snare (Noise + Body Tone)
      const noise = ctx.createBufferSource()
      noise.buffer = createNoiseBuffer(ctx, 0.15)
      const filter = ctx.createBiquadFilter()
      filter.type = 'highpass'
      filter.frequency.setValueAtTime(900, when)
      const nGain = ctx.createGain()
      nGain.gain.setValueAtTime(0.32, when)
      nGain.gain.exponentialRampToValueAtTime(0.001, when + 0.14)
      noise.connect(filter)
      filter.connect(nGain)
      nGain.connect(dest)
      noise.start(when)

      const body = ctx.createOscillator()
      const bGain = ctx.createGain()
      body.type = 'triangle'
      body.frequency.setValueAtTime(210, when)
      body.frequency.exponentialRampToValueAtTime(110, when + 0.08)
      bGain.gain.setValueAtTime(0.3, when)
      bGain.gain.exponentialRampToValueAtTime(0.001, when + 0.1)
      body.connect(bGain)
      bGain.connect(dest)
      body.start(when)
      body.stop(when + 0.11)
    }
    return
  }

  if (track === 'perc') {
    const noise = ctx.createBufferSource()
    noise.buffer = createNoiseBuffer(ctx, stepVal === 1 ? 0.06 : 0.14)
    const filter = ctx.createBiquadFilter()
    filter.type = stepVal === 1 ? 'highpass' : 'bandpass'
    filter.frequency.setValueAtTime(stepVal === 1 ? 6500 : 1450, when)
    filter.Q.setValueAtTime(stepVal === 1 ? 1 : 2.2, when)
    const gain = ctx.createGain()
    gain.gain.setValueAtTime(stepVal === 1 ? 0.16 : 0.28, when)
    gain.gain.exponentialRampToValueAtTime(0.001, when + (stepVal === 1 ? 0.055 : 0.13))
    noise.connect(filter)
    filter.connect(gain)
    gain.connect(dest)
    noise.start(when)
    return
  }

  const degIdx = Math.max(0, Math.min(4, stepVal - 1))
  const leadFreq = freqs[degIdx]

  if (track === 'bass') {
    // Warm filtered Wolf Sub-Bass (-2 octaves)
    const osc = ctx.createOscillator()
    const filter = ctx.createBiquadFilter()
    const gain = ctx.createGain()
    osc.type = 'sawtooth'
    osc.frequency.setValueAtTime(leadFreq / 4, when)
    filter.type = 'lowpass'
    filter.frequency.setValueAtTime(520, when)
    filter.frequency.exponentialRampToValueAtTime(180, when + 0.24)
    gain.gain.setValueAtTime(0.28, when)
    gain.gain.exponentialRampToValueAtTime(0.001, when + 0.28)
    osc.connect(filter)
    filter.connect(gain)
    gain.connect(dest)
    osc.start(when)
    osc.stop(when + 0.3)
    return
  }

  if (track === 'lead') {
    // Bright Fox Synth Lead
    const osc = ctx.createOscillator()
    const osc2 = ctx.createOscillator()
    const filter = ctx.createBiquadFilter()
    const gain = ctx.createGain()
    osc.type = 'triangle'
    osc2.type = 'sine'
    osc.frequency.setValueAtTime(leadFreq, when)
    osc2.frequency.setValueAtTime(leadFreq * 2, when)
    filter.type = 'lowpass'
    filter.frequency.setValueAtTime(2800, when)
    gain.gain.setValueAtTime(0.22, when)
    gain.gain.exponentialRampToValueAtTime(0.001, when + 0.26)
    osc.connect(filter)
    osc2.connect(filter)
    filter.connect(gain)
    gain.connect(dest)
    osc.start(when)
    osc2.start(when)
    osc.stop(when + 0.28)
    osc2.stop(when + 0.28)
    return
  }

  // Bunny Sparkle Bell Arp (+1 octave glassy chime)
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.type = 'sine'
  osc.frequency.setValueAtTime(leadFreq * 2, when)
  gain.gain.setValueAtTime(0.14, when)
  gain.gain.exponentialRampToValueAtTime(0.001, when + 0.19)
  osc.connect(gain)
  gain.connect(dest)
  osc.start(when)
  osc.stop(when + 0.21)
}

/**
 * Pure PCM 16-bit WAV encoder (zero external dependencies, unit-testable!).
 */
export function encodeFloat32StereoToWavBuffer(
  left: Float32Array,
  right: Float32Array,
  sampleRate: number,
): ArrayBuffer {
  const numFrames = Math.min(left.length, right.length)
  const numChannels = 2
  const bytesPerSample = 2
  const dataSize = numFrames * numChannels * bytesPerSample
  const buffer = new ArrayBuffer(44 + dataSize)
  const view = new DataView(buffer)

  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i))
  }

  writeStr(0, 'RIFF')
  view.setUint32(4, 36 + dataSize, true)
  writeStr(8, 'WAVE')
  writeStr(12, 'fmt ')
  view.setUint32(16, 16, true) // PCM chunk size
  view.setUint16(20, 1, true) // PCM format
  view.setUint16(22, numChannels, true)
  view.setUint32(24, sampleRate, true)
  view.setUint32(28, sampleRate * numChannels * bytesPerSample, true)
  view.setUint16(32, numChannels * bytesPerSample, true)
  view.setUint16(34, 16, true)
  writeStr(36, 'data')
  view.setUint32(40, dataSize, true)

  let offset = 44
  for (let i = 0; i < numFrames; i++) {
    const l = Math.max(-1, Math.min(1, left[i]))
    const r = Math.max(-1, Math.min(1, right[i]))
    view.setInt16(offset, l < 0 ? l * 0x8000 : l * 0x7fff, true)
    offset += 2
    view.setInt16(offset, r < 0 ? r * 0x8000 : r * 0x7fff, true)
    offset += 2
  }

  return buffer
}

/**
 * Render `loops` full bars of the current PawBeats song offline into a crisp 44.1kHz stereo WAV Blob!
 */
export async function renderSongToWavBlob(song: BeatSongState, loops = 2): Promise<Blob> {
  const sampleRate = 44100
  const stepSec = 60 / song.bpm / 4 // 16th note duration
  const totalSteps = STEPS_COUNT * Math.max(1, loops)
  const durationSec = totalSteps * stepSec + 0.45
  const offline = new OfflineAudioContext(2, Math.ceil(durationSec * sampleRate), sampleRate)

  const master = offline.createGain()
  master.gain.value = 0.85
  master.connect(offline.destination)

  const tracks: TrackId[] = ['kick', 'bass', 'lead', 'arp', 'perc']
  for (let stepIdx = 0; stepIdx < totalSteps; stepIdx++) {
    const localStep = stepIdx % STEPS_COUNT
    const when = stepIdx * stepSec + 0.02
    for (const tr of tracks) {
      if (song.muted[tr]) continue
      const val = song.grid[tr][localStep]
      if (val > 0) {
        triggerTrackSound(offline, master, tr, val, song.scale, when)
      }
    }
  }

  const rendered = await offline.startRendering()
  const wavBuf = encodeFloat32StereoToWavBuffer(
    rendered.getChannelData(0),
    rendered.getChannelData(1),
    sampleRate,
  )
  return new Blob([wavBuf], { type: 'audio/wav' })
}
