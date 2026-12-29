import { serializeCase, deserializeCase, maxSaveSize } from './transfer.js'
import { saved, checkpoint, recollections, write } from './save.js'
import { endings } from './story.js'
import { issue, serviceDay } from './daily.js'

const kind = 'floor-zero/collection'
const edition = 1
const modes = ['story', 'film']
export const collectionLimit = 2 * maxSaveSize + 24 * 1024
const object = (value) => !!value && typeof value === 'object' && !Array.isArray(value)
function validate(value) {
  if (!value) throw Error('Invalid Floor Zero collection')
}
const bounded = (n) => Number.isFinite(n) && n >= 0 && n <= 1000000

// Include neither lobby identifiers nor saved preferences. Only known result
// keys are copied. The same chapter importer validates every embedded file.
function bookFrom(data) {
  validate(object(data) && Array.isArray(data.endings) && object(data.times))
  validate(Number.isSafeInteger(data.victories) && bounded(data.victories))
  validate(
    data.endings.length <= Object.keys(endings).length &&
      data.endings.every((k) => typeof k === 'string' && Object.hasOwn(endings, k)),
  )
  const book = { endings: [...new Set(data.endings)], times: {}, victories: data.victories }
  for (const [key, time] of Object.entries(data.times)) {
    validate(/^(story|film|challenge)-(calm|normal|nightmare)(-team)?$/.test(key) && bounded(time))
    book.times[key] = time
  }
  if (data.dailies !== undefined) {
    validate(object(data.dailies) && Object.keys(data.dailies).length <= 14 * 6)
    book.dailies = {}
    for (const [key, marks] of Object.entries(data.dailies)) {
      const m = key.match(/^([1-9]\d{0,5}|0)\/(calm|normal|nightmare)\/(solo|team)$/)
      validate(
        m &&
          issue(Number(m[1])) &&
          object(marks) &&
          bounded(marks.time) &&
          bounded(marks.score) &&
          Number.isInteger(marks.score),
      )
      book.dailies[key] = { time: marks.time, score: marks.score }
    }
  }
  for (const k of ['dispatch', 'meal', 'photo']) if (data[k] === true) book[k] = true
  return book
}

export function exportCollection() {
  const chapters = []
  for (const mode of modes) {
    const state = saved(mode)
    if (!state) continue
    const data = serializeCase(state)
    deserializeCase(data)
    chapters.push({ data: JSON.parse(data), savedAt: state.savedAt || 0 })
  }
  // Import in play order, so the most recent game remains on top of the menu.
  chapters.sort((a, b) => a.savedAt - b.savedAt)
  const text = JSON.stringify({
    type: kind,
    edition,
    chapters: chapters.map((s) => s.data),
    records: bookFrom(recollections()),
  })
  validate(text.length <= collectionLimit)
  return text
}
export function importProgress(text) {
  validate(typeof text === 'string' && text.length <= collectionLimit)
  const raw = JSON.parse(text)
  if (raw?.type !== kind) return { single: deserializeCase(text) }
  validate(raw.edition === edition && Array.isArray(raw.chapters) && raw.chapters.length <= 2)
  const chapters = raw.chapters.map((row) => deserializeCase(JSON.stringify(row)))
  validate(new Set(chapters.map((s) => s.mode)).size === chapters.length)
  const records = bookFrom(raw.records)
  validate(chapters.length || records.victories || records.endings.length)
  return { chapters, records }
}
export function mergeRecords(current, incoming) {
  const book = bookFrom(current),
    other = bookFrom(incoming)
  book.endings = [...new Set([...book.endings, ...other.endings])]
  // A duplicate backup must not count as another victory.
  book.victories = Math.max(book.victories, other.victories)
  if (Array.isArray(current.recent)) book.recent = current.recent.slice(-8)
  for (const k of ['dispatch', 'meal', 'photo']) if (other[k]) book[k] = true
  for (const [k, v] of Object.entries(other.times)) book.times[k] = Math.min(book.times[k] ?? Infinity, v)
  if (other.dailies) {
    book.dailies ??= {}
    const today = serviceDay()
    for (const [k, v] of Object.entries(other.dailies)) {
      const day = Number(k.split('/')[0])
      if (day > today || day < today - 13) continue
      if (!book.dailies[k] || v.time < book.dailies[k].time) book.dailies[k] = v
    }
    for (const k of Object.keys(book.dailies)) if (Number(k.split('/')[0]) < today - 13) delete book.dailies[k]
  }
  return book
}
export function restoreCollection(bundle, selected) {
  const book = mergeRecords(recollections(), bundle.records)
  let stored = write('records', book)
  const time = Date.now()
  for (const [i, state] of bundle.chapters.entries()) {
    if (!selected.includes(state.mode)) continue
    const stamp = time - bundle.chapters.length + i + 1
    if (!checkpoint(state, stamp)) stored = false
  }
  return stored
}
