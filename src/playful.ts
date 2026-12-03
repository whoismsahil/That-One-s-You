/**
 * Cheeky legends for nicknames, usernames and made-up names.
 * Teasing stays affectionate: a rare real name can land here too.
 */
import { invented, type Legend } from './legends.ts'
import { AFTERMATHS } from './quirks.ts'
import { pick, type Random } from './random.ts'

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

/** Names made for fun are teased about what gives them away. */
const VOICES: Record<Flavour, Voice> = {
  rhyme: {
    titles: ['Accidental Poet', 'Walking Jingle', 'Rhyme That Got Away', 'Two-Beat Wonder', 'Poet by Mistake', 'Jingle Laureate'],
    deeds: [
      '{n} could not be said just once, so the sky said it all night and annoyed several planets.',
      '{n} introduced themselves to a comet, who is still humming it three hundred years later.',
      'The gods tried to call {n} in for supper and ended up forming a band.',
      '{n} cannot order coffee without it turning into a song.',
      'The sky heard {n} once and has had it stuck in its head all week.',
      '{n} was rejected by three poets for being too catchy.',
    ],
  },
  numbers: {
    titles: ['Username Already Taken', 'Final Boss of the Night', 'Keeper of the Password', 'Player One of the Heavens', 'Admin of the Cosmos', 'Beta Tester of Stars'],
    deeds: [
      '{n} tried to register a star and was told that name was taken, so took the whole constellation.',
      'Astronomers asked {n} for a stronger password. {n} added three stars and a special character.',
      '{n} logged in once, many ages ago, and has simply never logged out.',
      '{n} has two-factor authentication on a single star.',
      'Somewhere {n} is still waiting for the verification email from Mars.',
      '{n} cleared the cosmic cookies and forgot who the Moon was.',
    ],
  },
  stretched: {
    titles: ['Loooong Echo', 'Extra Letter Enthusiast', 'One Who Holds the Note', 'Dramatic Entrance', 'Marathon Vowel', 'Slow-Motion Hello'],
    deeds: [
      '{n} was called across such a wide valley that the letters never stopped arriving.',
      '{n} believes anything worth saying is worth saying for much longer.',
      'The sky ran out of room while writing {n} and had to carry on into next week.',
      '{n} takes so long to say that a planet finished its orbit halfway through.',
      'Astronomers bought a wider telescope just to fit all of {n} in.',
      '{n} is still arriving; please hold the extra letters.',
    ],
  },
  echo: {
    titles: ['Double Trouble', 'Encore Star', 'Twice-Said Wonder', 'Echo With Opinions', 'Rerun Royalty', 'Pair of One'],
    deeds: [
      '{n} was so good the first time that the universe immediately asked for it again.',
      '{n} does everything twice, including sneezing, which has caused two meteor showers.',
      'Shout {n} into any canyon and the canyon will say it already knows.',
      '{n} ordered one star and received two, which seemed right.',
      'The mirror asked {n} to go first, then went second anyway.',
      '{n} claps with an encore already planned.',
    ],
  },
  mash: {
    titles: ['Cat on the Keyboard', 'Unpronounceable Marvel', 'Vowel Saver', 'Secret Code of the Sky', 'Typo of Destiny', 'Consonant Collector'],
    deeds: [
      '{n} was written by a very small cat walking across the heavens, and nobody dares correct it.',
      '{n} is saving all the vowels for a special occasion.',
      'Seven oracles have tried to say {n} aloud. Six gave up and one sneezed.',
      '{n} is what a meteor says when it stubs a toe.',
      'The oracle printed {n} and then checked whether the cat was on the keys.',
      '{n} wins every spelling contest by refusing to be spelled.',
    ],
  },
}

export function playful(name: string, rng: Random): Legend {
  const flavour = flavourOf(name)
  // Anything else made up is as free to be anything as a name with no known meaning.
  if (!flavour) return invented(name, rng)
  const voice = VOICES[flavour]
  return {
    epithet: `the ${pick(rng, voice.titles)}`,
    legend: `${pick(rng, voice.deeds).replaceAll('{n}', name)} ${pick(rng, AFTERMATHS)}`,
  }
}
