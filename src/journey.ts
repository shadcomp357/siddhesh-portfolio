// Turns the scroll position into a place on the road, and back.
import { contact, credentials, skills, work } from './content'

export type Stop = { id: string; label: string }
export const stops: Stop[] = [
  { id: 'intro', label: 'Start' },
  { id: 'skills', label: skills.heading },
  ...work.map((w) => ({ id: w.id, label: w.title })),
  { id: credentials.id, label: credentials.heading },
  { id: contact.id, label: 'Hilltop: contact' },
]
export const LAST = stops.length - 1

/** Scroll lengths, in screen heights: the walk between two stops, and the rest at each one. */
const WALK = 1.7, REST = 0.42

/** Scroll range [from, to] in screen heights during which the guide stands at each stop. */
export const holds: [number, number][] = stops.map((_, i) => {
  const from = i === 0 ? 0 : i * (REST + WALK) - REST * 0.6
  return [from, from + (i === 0 ? REST * 0.4 : i === LAST ? REST * 0.5 : REST)]
})
/** Whole scroll length in screen heights, without the last screen itself. */
export const total = holds[LAST][1]

/** Place on the journey: 0 is the start, 1 the workshop, 1.5 halfway to the next stop. */
export function progressAt(y: number) {
  for (let i = 0; i < LAST; i++) {
    if (y <= holds[i][1]) return i
    const [a, b] = [holds[i][1], holds[i + 1][0]]
    if (y < b) {
      // Sets off and arrives gently, with an even walk in between.
      const t = (y - a) / (b - a), e = 0.16
      return i + (t < e ? (t * t) / (2 * e) : t > 1 - e ? 1 - e - (1 - t) ** 2 / (2 * e) : t - e / 2) / (1 - e)
    }
  }
  return LAST
}

/** Where to scroll for a stop. */
export const scrollFor = (i: number) => (i === 0 ? 0 : i === LAST ? holds[i][1] : (holds[i][0] + holds[i][1]) / 2)

/** Where he walks on to when the visitor lets go halfway: ahead if they had clearly set off, otherwise back.
 *  Null when he already stands at a stop. */
export function settleFrom(y: number, forward: boolean): number | null {
  for (let i = 0; i < LAST; i++) {
    const a = holds[i][1], b = holds[i + 1][0]
    if (y > a && y < b) {
      const share = (y - a) / (b - a)
      return forward ? (share > 0.05 ? i + 1 : i) : share < 0.95 ? i : i + 1
    }
  }
  return null
}
