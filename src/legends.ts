/**
 * Writes legends. When a name's meaning is known, the legend is about things that
 * belong to that meaning; otherwise it is about anything in the sky. Either way it is
 * assembled from loose parts, so two names rarely hear the same thing.
 */
import { ACTS, AFTERMATHS, RANKS, ROLES, THINGS_OF_THE_SKY } from './quirks.ts'
import { pick, type Random } from './random.ts'

interface Theme {
  /** Words in a meaning that point to this theme. */
  words: RegExp
  /** First half of a title, saying which meaning it grew from. */
  marks: string[]
  /** Objects that belong to the meaning. */
  things: string[]
}

const theme = (words: string, marks: string, things: string): Theme => ({
  words: new RegExp(`\\b(${words})`, 'i'),
  marks: marks.split(', '),
  things: things.split(', '),
})

// Order matters: the first theme that matches wins.
const THEMES: Theme[] = [
  theme(
    'god|lord|divine|heaven|holy|sacred|blessed|worship|prayer|angel',
    'Wish, Blessing, Heaven-Sent, Candle',
    'a halo slightly too big, a pocket blessing, an angel’s lost slipper, a prayer written on a napkin, the key to a very small heaven, a candle that will not blow out',
  ),
  theme(
    'sun|dawn|morning|day|sunrise',
    'Dawn, Sunrise, Morning, First Light',
    'a spoonful of sunrise, the snooze button of the sun, a rooster with no voice, a freshly toasted dawn, the first yawn of the day, a jar of morning',
  ),
  theme(
    'moon|night|dusk|evening|dark',
    'Moonlit, Midnight, Dusk, Night',
    'the Moon’s pyjamas, a pocket of midnight, an owl’s reading glasses, a nightlight for nervous stars, the dusk’s spare curtain, a secret told after dark',
  ),
  theme(
    'light|bright|shin|radian|lamp|clear|white|glow|brilliant|lustre',
    'Lantern, Bright, Spark, Glow',
    'a lamp that giggles, a leftover spark, a very shy glow-worm, the brightest button in the sky, a lighthouse the size of a thimble, a ray of light on a leash',
  ),
  theme(
    'shore|coast|sea|ocean|water|river|lake|rain|wave|stream|island',
    'Tide, River, Rain, Harbour',
    'a wave that forgot to go back, a teacup of ocean, a river with hiccups, a rain cloud on a lead, a boat made of one shell, the tide’s timetable',
  ),
  theme(
    'flower|blossom|lotus|rose|jasmine|garden|bloom|tree|leaf|forest|branch|green|spring',
    'Blossom, Orchard, Seed, Garden',
    'a sunflower that faces the wrong way, a seed of unknown intentions, a very small forest, a rose with opinions, a lotus in a soup bowl, spring in an envelope',
  ),
  theme(
    'lion|tiger|eagle|bird|wolf|bear|horse|deer|swan|falcon|animal|peacock',
    'Lion, Winged, Wild, Untamed',
    'a lion’s bedtime blanket, a peacock’s spare feather, a wolf who prefers salad, a swan with a grudge, a tiger that purrs, an eagle’s reading list',
  ),
  theme(
    'king|queen|prince|princess|ruler|royal|noble|crown|leader|chief|master|emperor|command',
    'Crowned, Royal, Throne, Sovereign',
    'a crown two sizes too big, a throne with a squeak, a royal decree about naps, the sceptre of snacks, a very small kingdom, a cape that trips people',
  ),
  theme(
    'brave|strong|strength|warrior|victor|conquer|hero|protect|defend|guard|resolute|power|mighty|battle|army|spear|shield|valou?r',
    'Fearless, Night Guard, Warrior, Shield',
    'a shield made of a saucepan lid, a dragon’s apology note, a sword used for cake, a helmet full of daisies, the courage of a tiny hamster, a battle flag turned picnic cloth',
  ),
  theme(
    'love|belov|dear|affection|friend|companion|tender|heart|darling|sweet',
    'Beloved, Warm, Heart, Dear',
    'a love letter with no stamp, a hug saved for later, two hearts on one string, a valentine from a comet, the last slice shared, a friendship bracelet for Saturn',
  ),
  theme(
    'wis|know|intelligen|learn|mind|counsel|thought|scholar|insight|discern',
    'Wise, Scholar, Puzzle, Counsel',
    'an overdue book from the stars, a map of every question, an owl’s homework, the answer without the question, a pair of very clever spectacles, a footnote that talks back',
  ),
  theme(
    'peace|calm|rest|comfort|gentle|quiet|serene|patien|soft|mild',
    'Still, Gentle, Peaceful, Soft',
    'a hammock between two moons, a teaspoon of quiet, a lullaby for meteors, a very patient snail, a pillow that sighs, the calm after a sneeze',
  ),
  theme(
    'joy|happ|laugh|delight|cheer|glad|merry|smile|fortun|luck|prosper|wealth|success|auspicious',
    'Lucky, Laughing, Merry, Joyful',
    'a horseshoe that tickles, a pocketful of giggles, a four-leaf comet, a confetti cannon with one shot, a winning ticket to nowhere, a smile on a string',
  ),
  theme(
    'life|alive|living|new|young|born|birth|beginning|first',
    'Newborn, First, Waking, Fresh',
    'a brand new Monday, the first step of a baby star, a freshly hatched planet, a beginning still in its wrapper, an unopened box of tomorrow, the very first hiccup',
  ),
  theme(
    'grace|graci|beaut|fair|handsome|lovely|elegan|charm',
    'Graceful, Silver, Dancing, Lovely',
    'a ballet shoe for a comet, a ribbon from the northern lights, a mirror that only compliments, a silver step with no stairs, a fan made of moonbeams, an elegant sneeze',
  ),
  theme(
    'gift|offering|give|generous|charity|answer',
    'Gifted, Open-Handed, Giving, Present',
    'a present with no card, a box of spare wonders, a gift receipt from the stars, a ribbon that unties itself, an extra helping of light, a surprise wrapped in cloud',
  ),
  theme(
    'praise|famous|fame|honou?r|renown|glory|exalt|high|great|boundless|immeasur',
    'Praised, Famous, High, Boundless',
    'a trophy for best twinkling, a statue of a cloud, an autograph from Orion, applause saved in a jar, a very long red carpet, a medal for showing up',
  ),
  theme(
    'truth|true|faith|promise|oath|loyal|pure|honest|righteous|just|witness',
    'True, Faithful, Honest, Promise',
    'a promise tied with string, a compass that cannot fib, an oath sworn on a muffin, the truth in plain wrapping, a pinky swear with the Moon, a loyal pet rock',
  ),
  theme(
    'song|sing|music|poet|voice|speech|word|sound|melody',
    'Singing, Melody, Verse, Humming',
    'a rhyme for the word orange, a trumpet full of stardust, a song with one extra note, a drum borrowed from thunder, a lullaby that got stuck, a humming teacup',
  ),
  theme(
    'sky|star|cloud|wind|air|space|storm|thunder|lightning|fire|flame|snow|earth|stone|rock|mountain|gold|jewel|pearl|gem',
    'Storm, Sky, Elemental, Pearl',
    'a pocket thunderclap, a snowflake that will not melt, a lightning bolt used as a bookmark, a pearl with a cold, a cloud shaped like a duck, a very small volcano',
  ),
]

/** One sentence of doing and one of what came of it, each picked on its own. */
function tell(name: string, things: readonly string[], rng: Random): string {
  const act = pick(rng, ACTS).replace('{x}', pick(rng, things))
  return `${name} ${act}. ${pick(rng, AFTERMATHS)}`
}

export interface Legend {
  epithet: string
  legend: string
}

/** A legend that grows out of a known meaning. */
export function themed(name: string, meaning: string, rng: Random): Legend | null {
  const match = THEMES.find((t) => t.words.test(meaning))
  if (!match) return null
  return { epithet: `the ${pick(rng, match.marks)} ${pick(rng, ROLES)}`, legend: tell(name, match.things, rng) }
}

/** For names whose meaning is unknown or fits no theme. */
export function invented(name: string, rng: Random): Legend {
  return { epithet: `the ${pick(rng, RANKS)} ${pick(rng, ROLES)}`, legend: tell(name, THINGS_OF_THE_SKY, rng) }
}
