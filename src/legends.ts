/**
 * Writes legends. When a name's meaning is known, the legend is drawn from a
 * theme that matches it; otherwise it is assembled from many small parts.
 */
import { pick, type Random } from './random.ts'

interface Theme {
  /** Words in a meaning that point to this theme. */
  words: RegExp
  titles: string[]
  deeds: string[]
}

const theme = (words: string, titles: string, deeds: string[]): Theme => ({
  words: new RegExp(`\\b(${words})`, 'i'),
  titles: titles.split(', '),
  deeds,
})

// Order matters: the first theme that matches wins.
const THEMES: Theme[] = [
  theme('god|lord|divine|heaven|holy|sacred|blessed|worship|prayer|angel', 'Answered Wish, Quiet Blessing, Heaven-Lent Light, Candle of the High Sky', [
    '{n} was a wish someone made so softly that only the sky heard, and the sky said yes.',
    'The heavens lent {n} to the world for one evening and then could not bring themselves to ask for the light back.',
    'Whenever someone gives thanks under an open sky, {n} burns a little steadier.',
  ]),
  theme('sun|dawn|morning|day|sunrise', 'Dawn Carrier, Little Sunrise, Morning Smuggler, Keeper of First Light', [
    '{n} hid one spoonful of morning in a pocket and let it out whenever the night felt too long.',
    'Roosters have been confused for centuries, because {n} shines as though the day has already begun.',
    '{n} walks ahead of the sun, knocking on windows so that nobody misses it.',
  ]),
  theme('moon|night|dusk|evening|dark', 'Moon Friend, Night Gardener, Keeper of the Late Hours, Dusk Whisperer', [
    '{n} stayed up so the moon would not have to keep watch alone.',
    'When the world fell asleep, {n} tucked in the corners of the night.',
    '{n} knows every secret ever told after midnight and has not repeated one.',
  ]),
  theme('light|bright|shin|radian|lamp|clear|white|glow|brilliant|lustre', 'Lantern Bearer, Bright Answer, Spark Keeper, Light in the Window', [
    '{n} lit one lamp for a lost traveller and then forgot, quite happily, to put it out.',
    'Shadows tried to argue with {n} once, and left looking rather pale.',
    '{n} shares light the way other people share sweets: freely, and with both hands.',
  ]),
  theme('shore|coast|sea|ocean|water|river|lake|rain|wave|stream|island', 'Tide Reader, River Friend, Rain Caller, Harbour Light', [
    '{n} taught the tide to come back, which it has done faithfully ever since.',
    'Every boat that lost its way found that {n} had left the water a little calmer.',
    '{n} poured the first rain from a silver cup and then stood outside to enjoy it.',
  ]),
  theme('flower|blossom|lotus|rose|jasmine|garden|bloom|tree|leaf|forest|branch|green|spring', 'Wild Blossom, Orchard Keeper, Seed Sower, Garden That Wanders', [
    'Wherever {n} paused to think, something small and green came up behind.',
    '{n} planted one seed in the dark to see what would happen, and the sky has been flowering since.',
    'Bees still search the night for {n}, certain there must be honey somewhere near.',
  ]),
  theme('lion|tiger|eagle|bird|wolf|bear|horse|deer|swan|falcon|animal|peacock', 'Gentle Lion, Skyward Wing, Friend of Wild Things, Untamed One', [
    'The wildest creature in the sky lay down beside {n} and has refused to move.',
    '{n} learned the language of animals and mostly uses it to settle their quarrels.',
    'On windy nights {n} can be seen racing something with wings, and not losing.',
  ]),
  theme('king|queen|prince|princess|ruler|royal|noble|crown|leader|chief|master|emperor|command', 'Barefoot Monarch, Crownless Ruler, Throne of Starlight, Generous Sovereign', [
    '{n} was offered a crown and asked whether it might be shared instead.',
    'The stars held a vote on who should lead, and {n} was the only one not campaigning.',
    '{n} rules a very small kingdom with great seriousness and a snack for every visitor.',
  ]),
  theme('brave|strong|strength|warrior|victor|conquer|hero|protect|defend|guard|resolute|power|mighty|battle|army|spear|shield|valou?r', 'Unshaken Heart, Night Guard, Quiet Warrior, Shield of the Small', [
    '{n} stood between a very large darkness and a very small light until the darkness got bored.',
    'Nobody saw {n} win, because {n} preferred to settle things before they became battles.',
    'When something frightens the smaller stars, they move closer to {n}.',
  ]),
  theme('love|belov|dear|affection|friend|companion|tender|heart|darling|sweet', 'Beloved Wanderer, Warm Hearth, Keeper of Hearts, Friend to All', [
    'The sky grew so fond of {n} that it kept finding reasons for {n} to stay.',
    '{n} remembers every birthday in the heavens, including the ones comets try to hide.',
    'Two lonely stars were introduced by {n}, and have not stopped talking.',
  ]),
  theme('wis|know|intelligen|learn|mind|counsel|thought|scholar|insight|discern', 'Patient Scholar, Asker of Questions, Map Reader, Quiet Counsel', [
    '{n} read every constellation like a page and then started writing notes in the margins.',
    'The old stars bring their problems to {n}, who mostly listens until they solve them.',
    '{n} once answered a question so well that the sky went silent to enjoy it.',
  ]),
  theme('peace|calm|rest|comfort|gentle|quiet|serene|patien|soft|mild', 'Still Water, Gentle Hour, Peacemaker, Soft Landing', [
    '{n} hummed until two quarrelling comets forgot what they were arguing about.',
    'Anyone who looks at {n} for long enough breathes out without meaning to.',
    '{n} keeps a quiet corner of the sky for whoever has had a loud day.',
  ]),
  theme('joy|happ|laugh|delight|cheer|glad|merry|smile|fortun|luck|prosper|wealth|success|auspicious', 'Laughing Star, Lucky Spark, Bringer of Good News, Pocketful of Joy', [
    '{n} laughed so suddenly that three new stars fell out and stayed.',
    'People who catch sight of {n} tend to find a coin, a friend or a very good parking space.',
    '{n} carries good news the long way round so that more people can hear it.',
  ]),
  theme('life|alive|living|new|young|born|birth|beginning|first', 'New Beginning, First Breath, Ever-Awake, Spark of Morning', [
    '{n} was the first to try something in this part of the sky, and others took it as permission.',
    'Nothing near {n} stays dull; even old moons start making plans.',
    '{n} begins again every night with the enthusiasm of someone who has never done it before.',
  ]),
  theme('grace|graci|beaut|fair|handsome|lovely|elegan|charm', 'Graceful One, Dancer of the Sky, Silver Step, Quiet Beauty', [
    '{n} crossed the sky so lightly that not one star was woken.',
    'The northern lights took lessons from {n} and are still practising.',
    '{n} turns clumsy evenings into good ones simply by arriving.',
  ]),
  theme('gift|offering|give|generous|charity|answer', 'Open Hand, Unwrapped Present, Giver of Small Wonders', [
    '{n} arrived like a present with no card, and everyone has been guessing the sender since.',
    'Asked for a little light, {n} handed over all of it and found there was more.',
    '{n} leaves small bright things on other stars’ doorsteps and denies it.',
  ]),
  theme('praise|famous|fame|honou?r|renown|glory|exalt|high|great|boundless|immeasur', 'Much Praised, High Lantern, Boundless One, Echo of Good Names', [
    'The mountains learned the name {n} and have been repeating it back to one another.',
    '{n} was set higher than the rest and spends the time reaching down.',
    'Astronomers tried to measure how far {n} shines, and politely gave up.',
  ]),
  theme('truth|true|faith|promise|oath|loyal|pure|honest|righteous|just|witness', 'Kept Promise, True North, Honest Light, Faithful Witness', [
    '{n} said “I will be there” once, and has turned up every night since.',
    'Lost travellers trust {n} because this light has never once pointed the wrong way to be polite.',
    '{n} remembers every promise made under the open sky.',
  ]),
  theme('song|sing|music|poet|voice|speech|word|sound|melody', 'Night Singer, Verse Keeper, Humming Star, Echo of a Tune', [
    '{n} sang to fill a silence, and the sky has kept the rhythm ever since.',
    'On very clear nights {n} is said to be slightly out of breath from singing.',
    '{n} found a rhyme for every star, including the difficult ones.',
  ]),
  theme('sky|star|cloud|wind|air|space|storm|thunder|lightning|fire|flame|snow|earth|stone|rock|mountain|gold|jewel|pearl|gem', 'Storm Collector, Sky Wanderer, Keeper of the Elements, Pearl of the Night', [
    '{n} borrowed a little of the weather and has been very careful with it.',
    'The wind carries messages for {n} and has never once asked to read them.',
    '{n} gathered what the world had lying about and made it shine.',
  ]),
]

const AFTER_THEME = [
  'The old sky-watchers say that is why it was hung here, where nobody could miss it.',
  'It has kept its place ever since, and the neighbouring stars are glad of the company.',
  'On clear nights it is the first thing people point out to someone they like.',
  'Look for it when you need reminding, and it will look as though it was waiting.',
  'The night took a liking to the whole arrangement and has not asked for the space back.',
  'Children who find it are allowed one extra wish, though nobody can say who allows it.',
]

const ROLES = [
  'Lantern Keeper', 'Map Maker', 'Bell Ringer', 'Kite Flyer', 'Story Weaver', 'Cloud Shepherd', 'Moon Carpenter',
  'Comet Chaser', 'Letter Carrier', 'Door Opener', 'Lamp Mender', 'Wish Collector', 'Bridge Builder', 'Dream Tailor',
  'Echo Hunter', 'Tea Maker', 'Pebble Painter', 'Clock Winder', 'Net Mender', 'Seed Keeper', 'Ferry Pilot',
  'Window Watcher', 'Puzzle Solver', 'Drum Keeper', 'Ink Maker', 'Quilt Stitcher', 'Glass Blower', 'Path Finder',
]

const PLACES = [
  'of Dusk', 'of the North Wind', 'of Small Hours', 'of the Silver Hill', 'of First Rain', 'of the Open Gate',
  'of Quiet Streets', 'of the Seventh Tide', 'of Borrowed Moons', 'of the Long Road', 'of Paper Boats',
  'of the Last Train', 'of Warm Windows', 'of the Rooftops', 'of Falling Leaves', 'of the Far Orchard',
  'of Unsent Letters', 'of Blue Mornings',
]

const QUESTS = [
  'went looking for a lost glove and came back with a map of the whole sky',
  'once stayed behind to help the evening tidy up',
  'tied a ribbon to the highest cloud so friends could find the way over',
  'kept a jar by the door for every good day worth saving',
  'argued gently with the wind until it agreed to blow the other way',
  'repaired a crack in the moon using patience and a little flour',
  'walked all night to return a borrowed spoon',
  'drew a door on the horizon and then politely knocked',
  'taught a nervous comet how to take its time',
  'wrote a letter to tomorrow and received a reply',
  'carried a candle through a storm without once complaining about the wax',
  'found the place where echoes go to rest and sat with them a while',
  'swapped an umbrella for a handful of stars and thought it a fair trade',
  'counted every window with a light still on and wished each one well',
  'planted a clock to see whether more time would grow',
  'rowed a paper boat to the edge of the evening and back',
]

const QUIRKS = [
  'and never once asked for directions',
  'though supper went cold in the meantime',
  'while humming slightly off key',
  'wearing two different socks',
  'and told absolutely everyone about it afterwards',
  'without telling a soul',
  'and was only a little late',
  'with a biscuit saved for the journey home',
  'laughing at all the solemn parts',
  'and then did it again, just to be sure',
]

export interface Legend {
  epithet: string
  legend: string
}

/** A legend that grows out of a known meaning. */
export function themed(name: string, meaning: string, rng: Random): Legend | null {
  const match = THEMES.find((t) => t.words.test(meaning))
  if (!match) return null
  return {
    epithet: `the ${pick(rng, match.titles)}`,
    legend: `${pick(rng, match.deeds).replaceAll('{n}', name)} ${pick(rng, AFTER_THEME)}`,
  }
}

/** For names whose meaning is unknown or fits no theme. */
export function invented(name: string, rng: Random): Legend {
  return {
    epithet: `the ${pick(rng, ROLES)} ${pick(rng, PLACES)}`,
    legend: `${name} ${pick(rng, QUESTS)}, ${pick(rng, QUIRKS)}. ${pick(rng, AFTER_THEME)}`,
  }
}
