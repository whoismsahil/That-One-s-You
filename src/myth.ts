import { couple } from './couple.ts'
import { invented, themed } from './legends.ts'
import { NAMES } from './names.ts'
import { flavourOf, playful } from './playful.ts'
import { pick, seeded } from './random.ts'
import { letters } from './sky.ts'
import { isSolo, solo } from './solo.ts'
import type { Found } from './wiktionary.ts'

export interface Myth {
  name: string
  /** For example "Shore Keeper". */
  epithet: string
  /** Language and meaning are empty when the name is not on file. */
  language: string
  meaning: string
  story: string
  /** Where the language and meaning came from. */
  source: 'list' | 'wiktionary' | ''
}

const AFTERWARDS = [
  'The old sky-watchers say it was hung there so that the story would not be lost.',
  'It has kept its place ever since, and the neighbouring stars have grown used to the company.',
  'On clear nights it is usually the first thing people point out to someone they like.',
  'Nobody remembers who first noticed it, only that they stayed looking longer than they meant to.',
  'The night took a liking to it and has never asked for the space back.',
]

/** Capitalises names typed in lower case, leaving deliberate capitals alone. */
export function displayName(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .map((word) => (word === word.toLocaleLowerCase() ? word.charAt(0).toLocaleUpperCase() + word.slice(1) : word))
    .join(' ')
}

const PAIRS = [
  ['Two Skies, One Heart', '{a} and {b} were each given a patch of sky. By morning they had somehow ended up next door, with a heart in between that nobody will admit to hanging.'],
  ['Matching Orbit', 'Astronomers insist {a} and {b} are two separate constellations. The little heart beating between them suggests the astronomers have not been paying attention.'],
  ['Written in Pairs', 'The night tried drawing {a} alone, then {b} alone, and liked neither as much as this. It has kept them side by side ever since.'],
  ['Closest Neighbours', '{a} saves {b} the best view, and {b} pretends not to notice. The heart between them has been blushing for centuries.'],
]

const looked = new Map<string, Found>()

const firstName = (name: string) => displayName(name).split(/[\s-]/)[0]

/** The first name still to be looked up, or empty when it is already known. */
export function unknownName(name: string): string {
  const first = firstName(name)
  const key = first.toLocaleLowerCase()
  return couple(name) || letters(first).length < 2 || flavourOf(displayName(name)) || NAMES.has(key) || looked.has(key) ? '' : first
}

export function remember(first: string, found: Found) {
  looked.set(first.toLocaleLowerCase(), found)
}

/** The legend for a name. Taglines are shown without a leading "the". */
export function myth(name: string): Myth {
  const tale = write(name)
  return { ...tale, epithet: tale.epithet.replace(/^the /, '') }
}

function write(name: string): Myth {
  const shown = displayName(name)
  const key = firstName(name).toLocaleLowerCase()
  const record = NAMES.get(key)
  // A name made for fun stays playful even if part of it is in a dictionary.
  const found = flavourOf(shown) ? undefined : looked.get(key)
  const rng = seeded(`myth:${letters(name).join('').toLocaleLowerCase()}`)
  const pair = couple(name)
  if (pair) {
    const [a, b] = pair.map(displayName)
    const [epithet, story] = pick(rng, PAIRS)
    return {
      name: `${a} loves ${b}`,
      epithet,
      language: '',
      meaning: '',
      story: story.replaceAll('{a}', a).replaceAll('{b}', b),
      source: '',
    }
  }
  if (isSolo(name)) {
    const alone = solo(shown, rng)
    return { name: shown, epithet: alone.epithet, language: '', meaning: '', story: alone.legend, source: '' }
  }
  if (record) {
    return {
      name: shown,
      epithet: record.epithet,
      language: record.origin,
      meaning: record.meaning,
      story: `${record.legend} ${pick(rng, AFTERWARDS)}`,
      source: 'list',
    }
  }

  // Built from the meaning when there is one to build from.
  // Real names without a themed meaning get a gentle tale; unknown ones get a cheeky one.
  const tale = found ? (found.meaning && themed(shown, found.meaning, rng)) || invented(shown, rng) : playful(shown, rng)
  return {
    name: shown,
    epithet: tale.epithet,
    language: found?.language ?? '',
    meaning: found?.meaning ?? '',
    story: tale.legend,
    source: found ? 'wiktionary' : '',
  }
}
