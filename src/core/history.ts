import { shallowReactive } from 'vue'
import { cloneSong, decodeSongFromToken, encodeSongToToken, type BeatSongState } from './beatModel'

export function createHistory(song: BeatSongState) {
  const past = shallowReactive<BeatSongState[]>([])
  const future = shallowReactive<BeatSongState[]>([])
  let group = ''
  function travel(from: BeatSongState[], to: BeatSongState[]) {
    group = ''
    const next = from.pop()
    if (!next) return
    to.push(cloneSong(song))
    Object.assign(song, next)
  }
  return {
    past, future,
    remember(key = '') {
      if (key && group === key) return
      group = key
      past.push(cloneSong(song))
      if (past.length > 32) past.shift()
      future.length = 0
    },
    finish() { group = '' },
    undo() { travel(past, future) },
    redo() { travel(future, past) },
  }
}

export function projectJSON(song: BeatSongState): string {
  return JSON.stringify({ format: 'pawbeats', version: 1, data: encodeSongToToken(song) })
}

export function readProject(text: string): BeatSongState | null {
  if (text.length > 4096) return null
  try {
    const file = JSON.parse(text)
    if (file?.format !== 'pawbeats' || file.version !== 1 || typeof file.data !== 'string') return null
    return decodeSongFromToken(file.data)
  } catch { return null }
}
