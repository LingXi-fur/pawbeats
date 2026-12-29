import { describe, expect, it } from 'vitest'
import { encodeFloat32StereoToWavBuffer } from '../audioEngine'
import {
  buildSongShareUrl,
  computeTapBpm,
  decodeSongFromToken,
  encodeSongToToken,
  generateRandomGroove,
  SONG_PRESETS,
  STEPS_COUNT,
  TRACK_IDS,
} from '../beatModel'

describe('PawBeats beatModel & PCM WAV encoder', () => {
  it('ships 6 catchy built-in song presets with valid 5x16 step grids and accurate tap tempo', () => {
    expect(SONG_PRESETS).toHaveLength(6)
    for (const p of SONG_PRESETS) {
      for (const id of TRACK_IDS) {
        expect(p.song.grid[id]).toHaveLength(STEPS_COUNT)
      }
    }
    expect(computeTapBpm([0, 500, 1000, 1500])).toBe(120)
    expect(computeTapBpm([0])).toBeNull()
  })

  it('round-trips custom beat patterns through URL-safe share tokens', () => {
    const original = SONG_PRESETS[0].song
    const token = encodeSongToToken(original)
    expect(token).not.toContain('+')
    expect(token).not.toContain('/')

    const decoded = decodeSongFromToken(token)
    expect(decoded).not.toBeNull()
    expect(decoded!.bpm).toBe(original.bpm)
    expect(decoded!.scale).toBe(original.scale)
    expect(decoded!.grid.lead).toEqual(original.grid.lead)

    const url = buildSongShareUrl('https://lingxi-fur.github.io/pawbeats/', original)
    expect(url).toContain('#s=')
    expect(decodeSongFromToken('bad-token!!!')).toBeNull()
  })

  it('generates musical randomized grooves within valid value bounds', () => {
    const rnd = generateRandomGroove()
    expect(rnd.bpm).toBeGreaterThanOrEqual(90)
    expect(rnd.grid.kick[0]).toBe(1)
    expect(rnd.grid.kick[4]).toBe(2)
  })

  it('encodes valid RIFF/WAVE 16-bit stereo PCM headers for WAV export', () => {
    const samples = 441
    const left = new Float32Array(samples).fill(0.5)
    const right = new Float32Array(samples).fill(-0.5)
    const buf = encodeFloat32StereoToWavBuffer(left, right, 44100)
    const bytes = new Uint8Array(buf)
    const view = new DataView(buf)

    expect(String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3])).toBe('RIFF')
    expect(String.fromCharCode(bytes[8], bytes[9], bytes[10], bytes[11])).toBe('WAVE')
    expect(view.getUint16(22, true)).toBe(2) // stereo
    expect(view.getUint32(24, true)).toBe(44100)
    expect(buf.byteLength).toBe(44 + samples * 2 * 2)
  })
})
