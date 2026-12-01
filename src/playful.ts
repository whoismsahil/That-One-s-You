/**
 * Cheeky legends for nicknames, usernames and made-up names.
 * Teasing stays affectionate: a rare real name can land here too.
 */
import { pick, type Random } from './random.ts'
import type { Legend } from './legends.ts'

export type Flavour = 'rhyme' | 'numbers' | 'stretched' | 'echo' | 'mash'

/** What, if anything, gives a name away as one made for fun. */
export function flavourOf(name: string): Flavour | null {
  const lower = name.trim().toLocaleLowerCase()
  const words = lower.split(/[\s-]+/).filter(Boolean)
  if (/[\p{N}_@#$.!*]/u.test(lower)) return 'numbers'
  if (/(\p{L})\1\1/u.test(lower)) return 'stretched'
  if (words.length === 2 && words.every((w) => w.length >= 3 && w.length <= 7) && words[0].slice(-3) === words[1].slice(-3))
    return 'rhyme'
  if (words.some((w) => /^(\p{L}{2,4})\1$/u.test(w))) return 'echo'
  if (words.some((w) => /^[bcdfghjklmnpqrstvwxz]{3,}$/.test(w))) return 'mash'
  return null
}

interface Voice {
  titles: string[]
  deeds: string[]
}

const VOICES: Record<Flavour | 'any', Voice> = {
  rhyme: {
    titles: ['Accidental Poet', 'Walking Jingle', 'Rhyme That Got Away', 'Two-Beat Wonder'],
    deeds: [
      '{n} could not be said just once, so the sky said it all night and annoyed several planets.',
      '{n} introduced themselves to a comet, who is still humming it three hundred years later.',
      'The gods tried to call {n} in for supper and ended up forming a band.',
    ],
  },
  numbers: {
    titles: ['Username Already Taken', 'Final Boss of the Night', 'Keeper of the Password', 'Player One of the Heavens'],
    deeds: [
      '{n} tried to register a star and was told that name was taken, so took the whole constellation.',
      'Astronomers asked {n} for a stronger password. {n} added three stars and a special character.',
      '{n} logged in once, many ages ago, and has simply never logged out.',
    ],
  },
  stretched: {
    titles: ['Loooong Echo', 'Extra Letter Enthusiast', 'One Who Holds the Note', 'Dramatic Entrance'],
    deeds: [
      '{n} was called across such a wide valley that the letters never stopped arriving.',
      '{n} believes anything worth saying is worth saying for much longer.',
      'The sky ran out of room while writing {n} and had to carry on into next week.',
    ],
  },
  echo: {
    titles: ['Double Trouble', 'Encore Star', 'Twice-Said Wonder', 'Echo With Opinions'],
    deeds: [
      '{n} was so good the first time that the universe immediately asked for it again.',
      '{n} does everything twice, including sneezing, which has caused two meteor showers.',
      'Shout {n} into any canyon and the canyon will say it already knows.',
    ],
  },
  mash: {
    titles: ['Cat on the Keyboard', 'Unpronounceable Marvel', 'Vowel Saver', 'Secret Code of the Sky'],
    deeds: [
      '{n} was written by a very small cat walking across the heavens, and nobody dares correct it.',
      '{n} is saving all the vowels for a special occasion.',
      'Seven oracles have tried to say {n} aloud. Six gave up and one sneezed.',
    ],
  },
  any: {
    // Titles are assembled from RANKS and THINGS below, so they rarely repeat.
    titles: [],
    deeds: [
      'The sky checked every dictionary for {n}, found nothing, and was frankly delighted.',
      '{n} arrived without an appointment and has been given the window seat anyway.',
      'Scholars have debated the meaning of {n} for centuries, mostly over snacks.',
      '{n} claims to have invented the nap, and no star has been awake long enough to argue.',
      '{n} once tried to be mysterious and tripped over a small moon.',
      'There is only one {n} in the known universe, and the universe is coping.',
      '{n} was added to the heavens after asking nicely, and then asking again louder.',
      '{n} keeps a spare planet in one pocket and cannot remember why.',
      'Three comets say they know {n} personally. Two are exaggerating.',
      '{n} challenged a black hole to a staring contest and is still, technically, winning.',
      'The universe expanded slightly to make room for the personality of {n}.',
      '{n} was last seen explaining to Saturn how to wear a ring properly.',
      '{n} has strong opinions about Tuesdays and has shared them with every nebula.',
      '{n} put the milk in first, and the Milky Way has never recovered.',
    ],
  },
}

const RANKS = [
  'Chief', 'Grand', 'Self-Appointed', 'Honorary', 'Professional', 'Undefeated', 'Part-Time', 'Royal', 'Acting',
  'Legendary', 'Suspiciously Calm', 'Freelance', 'Certified', 'Reluctant', 'Senior', 'Unofficial',
]

const THINGS = [
  'Snack Officer', 'Daydreamer', 'Nap Champion', 'Plot Twist', 'Mystery Guest', 'Moon Botherer', 'Comet Wrangler',
  'Sock Finder', 'Biscuit Inspector', 'Giggle Merchant', 'Star Collector', 'Chaos Gardener', 'Puddle Jumper',
  'Pillow Strategist', 'Crumb Detective', 'Main Character',
]

const ENDINGS = [
  'The other constellations pretend not to be jealous.',
  'Please do not feed it after midnight.',
  'It is best viewed with snacks.',
  'Nobody has filed a complaint that stuck.',
  'The Moon says it was like this when they got there.',
  'Wave, and it will pretend not to have noticed.',
]

export function playful(name: string, rng: Random): Legend {
  const voice = VOICES[flavourOf(name) ?? 'any']
  const title = voice.titles.length ? pick(rng, voice.titles) : `${pick(rng, RANKS)} ${pick(rng, THINGS)}`
  return {
    epithet: `the ${title}`,
    legend: `${pick(rng, voice.deeds).replaceAll('{n}', name)} ${pick(rng, ENDINGS)}`,
  }
}
