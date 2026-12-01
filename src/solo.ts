/** Legends for a single letter or digit: not yet a name, with companions for company. */
import type { Legend } from './legends.ts'
import { pick, type Random } from './random.ts'

/** One Latin letter or digit. Single characters in other scripts can be whole names. */
export const isSolo = (name: string) => /^[a-z0-9]$/i.test(name.replace(/[^\p{L}\p{M}\p{N}]/gu, ''))

const TITLES = ['Just a Letter', 'One Brave Letter', 'A Letter on Its Own', 'Opening Letter', 'Only the First Letter']

const STORIES = [
  '{L} is just {a} {kind}, so four companion stars came over to keep it company until the rest arrives.',
  'This is only the {kind} {L}. The companion stars are holding its place and pretending they were not worried.',
  '{L} is just {a} {kind} for now. Four companions stand around it, politely waiting to hear how the word ends.',
  'Just the {kind} {L}, setting out early. Its four companions agreed to make up the shape while the others get ready.',
  '{L} is a single {kind} with very big plans. The companion stars are there so it does not have to shine alone.',
]

export function solo(name: string, rng: Random): Legend {
  const character = name.replace(/[^\p{L}\p{M}\p{N}]/gu, '').toLocaleUpperCase()
  const kind = /\d/.test(character) ? 'number' : 'letter'
  const title = pick(rng, TITLES)
  return {
    epithet: `the ${kind === 'number' ? title.replace(/Letter/g, 'Number') : title}`,
    legend: pick(rng, STORIES).replaceAll('{L}', character).replaceAll('{kind}', kind).replaceAll('{a}', 'a'),
  }
}
