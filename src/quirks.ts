/**
 * The loose parts legends are assembled from. Each slot is picked on its own, so the
 * number of different legends is the product of the pool sizes, not their sum.
 * Keep every phrase short: a whole legend has to fit on a postcard.
 */
import { pick, type Random } from './random.ts'

/** Things anyone might do with anything. Written so that "{x}" can be any object. */
export const ACTS = [
  'once smuggled {x} past the Moon',
  'traded a left shoe for {x}',
  'keeps {x} in an old teapot',
  'accidentally sat on {x}',
  'tried to return {x} without a receipt',
  'taught {x} to whistle',
  'hid {x} under a very small hat',
  'won {x} in a staring contest',
  'posted {x} to a penguin by mistake',
  'named {x} Gerald and refuses to explain',
  'took {x} for a walk on a long ribbon',
  'found {x} down the back of the sofa',
  'borrowed {x} in spring and still has it',
  'tucked {x} into bed with a story',
  'tried to fold {x} into a paper boat',
  'brought {x} to a party as a guest',
  'mistook {x} for a sandwich, briefly',
  'knitted {x} a tiny scarf',
  'challenged {x} to a dance-off and lost politely',
  'sold tickets to look at {x}',
  'polished {x} with the good towel',
  'wrote {x} a very long apology',
  'carried {x} upstairs one step per year',
  'asked {x} for directions and followed them',
  'planted {x} in a flowerpot to see what grew',
  'put {x} on the guest list twice',
  'insisted {x} take the window seat',
  'photographed {x} from its good side',
  'read the instructions for {x} only afterwards',
  'swore {x} winked first',
  'wrapped {x} up as a birthday present for the sky',
  'let {x} win at cards, four times running',
  'packed {x} for a weekend away',
  'tried to charge {x} overnight',
  'introduced {x} to a very surprised goat',
  'balanced {x} on one finger during breakfast',
  'hummed to {x} until it purred',
  'filed {x} under miscellaneous wonders',
  'rescued {x} from a puddle with a ladle',
  'invited {x} to tea and used the best cups',
  'gave {x} a haircut and nobody mentions it',
  'tried to open {x} with a spoon',
]

/** Objects for legends that have no meaning to grow from. */
export const THINGS_OF_THE_SKY = [
  'a spare comet', 'a pocket-sized thundercloud', 'the last biscuit of the universe', 'a sleepy meteor',
  'one of Saturn’s rings', 'a jar of leftover starlight', 'a very polite black hole', 'the echo of a sneeze',
  'a half-finished rainbow', 'the Moon’s house keys', 'a nebula in need of a bath', 'a runaway planet',
  'a single glittery sock', 'an umbrella for meteor showers', 'a map with no north', 'a bashful supernova',
  'the sky’s favourite mug', 'a wishing star on its day off', 'a bottle of bottled midnight', 'a small, opinionated asteroid',
  'the first yawn of the morning', 'a kite that refuses to land', 'an unread letter from Mars', 'a teaspoon of the Milky Way',
]

/** A second sentence: what came of it. */
export const AFTERMATHS = [
  'The Moon still brings it up at dinner.',
  'Three planets have asked for the recipe.',
  'Nobody has filed a complaint that stuck.',
  'Astronomers have agreed not to ask.',
  'It is now considered perfectly normal up there.',
  'Saturn pretends not to be jealous.',
  'The neighbouring stars took notes.',
  'A comet turned back just to see for itself.',
  'It made the evening news on Jupiter.',
  'The sky has been giggling about it since.',
  'Even the serious constellations cracked a smile.',
  'Please do not encourage it.',
  'There is a small plaque, slightly crooked.',
  'The paperwork is still floating somewhere near Venus.',
  'Mercury blames itself, as usual.',
  'It is best viewed with snacks.',
  'Children who spot it get one bonus wish.',
  'The wind has told absolutely everyone.',
  'No star has managed to copy it, though several tried.',
  'It has kept its place ever since, looking rather pleased.',
  'The night calls that a good day’s work.',
  'Pluto says this is why it left.',
  'Wave, and it will pretend not to have noticed.',
  'The old sky-watchers wrote it down twice, to be sure.',
  'To this day, the universe applauds quietly.',
  'A black hole offered to keep the secret and then did not.',
  'The sun asked to be included next time.',
  'It is the reason Tuesdays feel slightly odd.',
  'Look closely and you can see it still smirking.',
  'The Milky Way has never quite recovered.',
  'Two meteors got engaged while watching.',
  'Somebody up there is still looking for the lid.',
  'The stars rate it nine out of ten.',
  'It was voted most likely to happen again.',
  'The gods asked for an encore.',
  'Supper went cold, and it was worth it.',
]

/*
 * Titles are three words, each picked on its own ("Deputy Moon Wrangler"), so there are
 * far more titles than people likely to compare them. Keep each word short: the whole
 * title has to fit under a name on a postcard.
 */
export const RANKS = [
  'Chief', 'Grand', 'Honorary', 'Professional', 'Undefeated', 'Part-Time', 'Royal', 'Acting', 'Legendary',
  'Freelance', 'Certified', 'Reluctant', 'Senior', 'Unofficial', 'Deputy', 'Overqualified', 'Retired',
  'Apprentice', 'Accidental', 'Seasonal', 'Assistant', 'Head', 'Junior', 'Supreme', 'Secret', 'Official',
  'Interim', 'Veteran', 'Rookie', 'Weekend', 'Travelling', 'Resident', 'Founding', 'Self-Taught', 'Beloved',
  'Notorious', 'Humble', 'Fearless', 'Sleepy', 'Cheerful', 'Tireless', 'Curious', 'Ceremonial', 'Emergency',
  'Night-Shift', 'Award-Winning', 'Long-Serving', 'Fully Booked',
]

export const SUBJECTS = [
  'Moon', 'Comet', 'Sock', 'Biscuit', 'Star', 'Puddle', 'Pillow', 'Crumb', 'Lantern', 'Cloud', 'Teapot', 'Kite',
  'Blanket', 'Spoon', 'Wish', 'Echo', 'Pebble', 'Dream', 'Map', 'Button', 'Umbrella', 'Wonder', 'Giggle',
  'Snack', 'Nap', 'Meteor', 'Nebula', 'Orbit', 'Planet', 'Rainbow', 'Marble', 'Acorn', 'Waffle', 'Noodle',
  'Pancake', 'Muffin', 'Mango', 'Pickle', 'Feather', 'Ribbon', 'Candle', 'Bubble', 'Snowflake', 'Thimble',
  'Mitten', 'Slipper', 'Compass', 'Ladder', 'Postcard', 'Whistle', 'Jellybean', 'Mushroom', 'Seashell',
  'Raindrop', 'Firefly', 'Sunbeam', 'Doodle', 'Hiccup', 'Yawn', 'Sparkle',
]

export const JOBS = [
  'Officer', 'Champion', 'Botherer', 'Wrangler', 'Finder', 'Inspector', 'Merchant', 'Collector', 'Gardener',
  'Jumper', 'Strategist', 'Detective', 'Keeper', 'Shepherd', 'Admiral', 'Whisperer', 'Architect', 'Diplomat',
  'Accountant', 'Hunter', 'Painter', 'Tailor', 'Doodler', 'Tamer', 'Baker', 'Plumber', 'Juggler', 'Curator',
  'Librarian', 'Navigator', 'Ambassador', 'Mechanic', 'Conductor', 'Taster', 'Counter', 'Polisher', 'Herder',
  'Poet', 'Scout', 'Wizard', 'Captain', 'Engineer', 'Critic', 'Historian', 'Smuggler', 'Negotiator',
  'Enthusiast', 'Supervisor',
]

/** A title that opens with one of the given words, or with a rank. */
export function title(rng: Random, openers: string[] = RANKS): string {
  return `the ${pick(rng, openers)} ${pick(rng, SUBJECTS)} ${pick(rng, JOBS)}`
}
