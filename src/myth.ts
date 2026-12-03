import { couple } from './couple.ts'
import { invented, themed } from './legends.ts'
import { NAMES } from './names.ts'
import { flavourOf, playful } from './playful.ts'
import { AFTERMATHS, JOBS, SUBJECTS } from './quirks.ts'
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

/** Capitalises names typed in lower case, leaving deliberate capitals alone. */
export function displayName(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .map((word) => (word === word.toLocaleLowerCase() ? word.charAt(0).toLocaleUpperCase() + word.slice(1) : word))
    .join(' ')
}

// A couple's title is built like a single name's: "Joint Moon Keepers".
const PAIR_OPENERS = [
  'Joint', 'Matching', 'Paired', 'Twin', 'Double', 'Shared', 'Two-Seat', 'Side-by-Side', 'Inseparable',
  'Hand-in-Hand', 'Married-Up', 'Partnered', 'Mutual', 'Cosy', 'Smitten', 'Blushing', 'Doting', 'Lovestruck',
  'Moonstruck', 'Devoted', 'Giggling', 'Snuggled', 'Dreamy', 'Starry-Eyed',
]

const PAIR_OPENINGS = [
  '{a} and {b} were each given a patch of sky and had moved in next door by morning.',
  'The night drew {a} alone, then {b} alone, and liked neither as much as this.',
  '{a} saves {b} the best view, and {b} pretends not to notice.',
  'Astronomers insist {a} and {b} are two separate constellations. They are wrong.',
  '{a} lent {b} a star once and has never asked for it back.',
  '{b} laughs at all the jokes {a} tells, including the one about Saturn.',
  '{a} and {b} share one blanket of cloud and argue about who has more of it.',
  'When {a} yawns, {b} dims the lights without being asked.',
  '{a} tried to impress {b} with a comet and tripped over it instead.',
  '{b} keeps a spare orbit made up in case {a} drops by.',
  '{a} and {b} order for each other at the Milky Way and always get it right.',
  'Somebody tied {a} to {b} with a very long ribbon of starlight, and neither complained.',
]

const PAIR_ENDINGS = [
  'The heart in between has been blushing for centuries.',
  'Nobody will admit to hanging the heart between them.',
  'The other constellations find it a bit much.',
  'Venus takes full credit.',
  'The Moon has asked to be the third wheel, politely.',
  'It is the sweetest thing up there, by a wide margin.',
  'Cupid retired early after seeing it.',
  'Wishing stars now send couples their way.',
  'The sky has kept them side by side ever since.',
  'Even the black holes went a little soft.',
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
    const story = `${pick(rng, PAIR_OPENINGS)} ${pick(rng, PAIR_ENDINGS)}`
    return {
      name: `${a} loves ${b}`,
      epithet: `${pick(rng, PAIR_OPENERS)} ${pick(rng, SUBJECTS)} ${pick(rng, JOBS)}s`,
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
      story: `${record.legend} ${pick(rng, AFTERMATHS)}`,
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
