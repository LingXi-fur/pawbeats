import { describe, expect, it } from 'vitest'
import { computeTapBpm, createEmptyGrid, decodeSongFromToken, encodeSongToToken, TRACK_IDS, type BeatSongState } from '../beatModel'
import { createHistory, projectJSON, readProject } from '../history'

const blank = (): BeatSongState => ({
  title: '🦊练习', bpm: 151, scale: 'happy-major', grid: createEmptyGrid(),
  muted: {kick:false, bass:false, lead:false, arp:false, perc:false},
})
function legacy(extras: Record<string, unknown>) {
  return btoa(JSON.stringify({b:121, sc:'happy-major', g:TRACK_IDS.map(() => '0'.repeat(16)), ...extras}))
}
describe('portable projects', () => {
  it('keeps every combination of mute settings, including via JSON', () => {
    const state = blank()
    for(let mask = 0; mask < 32; mask++) {
      TRACK_IDS.forEach((id,i) => { state.muted[id] = Boolean(mask & 1 << i) })
      expect(decodeSongFromToken(encodeSongToToken(state))).toEqual(state)
      expect(readProject(projectJSON(state))).toEqual(state)
    }
  })
  it('keeps existing links and rejects invalid rows, sizes, masks and scales', () => {
    expect(decodeSongFromToken(legacy({}))?.muted).toEqual(blank().muted)
    for(const bad of [{sc:'constructor'}, {g:[]}, {m:32}, {m:-1}, {b:'3'}, {g:TRACK_IDS.map(()=>'0'.repeat(15))},
      {g:TRACK_IDS.map(()=>'9'.repeat(16))}, {g:TRACK_IDS.map(()=>'x'.repeat(16))}]) {
      expect(decodeSongFromToken(legacy(bad))).toBeNull()
    }
    expect(readProject(projectJSON(blank()).replace('"version":1','"version":2'))).toBeNull()
    expect(readProject('oops')).toBeNull()
    expect(readProject(projectJSON(blank())+' '.repeat(4096))).toBeNull()
  })
  it('keeps a bounded independent undo stack, groups typing, discards redo after a new edit', () => {
    const s = blank()
    const h = createHistory(s)
    h.remember('text')
    s.title = 'a'
    h.remember('text')
    s.title = 'abc'
    h.undo()
    expect(s.title).toBe('🦊练习')
    h.redo()
    expect(s.title).toBe('abc')
    h.remember()
    s.grid.lead[0] = 1
    h.undo()
    expect(s.grid.lead[0]).toBe(0)
    h.remember()
    expect(h.future.length).toBe(0)
    for(let i=0;i<50;i++) h.remember()
    expect(h.past).toHaveLength(32)
  })
  it('uses the same tempo bounds as the controls and links', () => {
    expect(computeTapBpm([0, 1000])).toBe(60)
    expect(computeTapBpm([0, 333])).toBe(180)
  })
})
