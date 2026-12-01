/**
 * Looks up a first name on English Wiktionary (text under CC BY-SA).
 * Entries are written for people, so this only reports what is stated plainly
 * and leaves a field empty rather than guess.
 */

export interface Found {
  language: string
  meaning: string
  /** The page the facts came from. */
  title: string
}

const LANGUAGES = [
  'Old Norse', 'Old English', 'Old French', 'Old High German', 'Ancient Greek', 'Koine Greek',
  'Akan', 'Albanian', 'Amharic', 'Arabic', 'Aramaic', 'Armenian', 'Basque', 'Bengali', 'Breton', 'Bulgarian',
  'Chinese', 'Czech', 'Danish', 'Dutch', 'English', 'Finnish', 'French', 'Gaelic', 'Georgian', 'German', 'Germanic',
  'Greek', 'Gujarati', 'Hausa', 'Hawaiian', 'Hebrew', 'Hindi', 'Hungarian', 'Icelandic', 'Igbo', 'Indonesian',
  'Irish', 'Italian', 'Japanese', 'Kannada', 'Korean', 'Latin', 'Lithuanian', 'Malay', 'Malayalam', 'Maori',
  'Marathi', 'Norse', 'Norwegian', 'Persian', 'Polish', 'Portuguese', 'Punjabi', 'Russian', 'Sanskrit',
  'Scottish', 'Serbian', 'Slavic', 'Somali', 'Spanish', 'Swahili', 'Swedish', 'Tagalog', 'Tamil', 'Telugu',
  'Thai', 'Turkish', 'Ukrainian', 'Urdu', 'Vietnamese', 'Welsh', 'Yiddish', 'Yoruba', 'Zulu',
]
const LANGUAGE = `(?:${LANGUAGES.join('|')})\\b`
const GIVEN_NAME = /\bgiven name\b/i

interface Entry {
  section: string
  etymology: string
  definition: string
}

/** One entry per language section that defines a given name. */
function entries(extract: string): Entry[] {
  return extract
    .split(/^== (?=[^=])/m)
    .slice(1)
    .flatMap((text) => {
      const section = text.slice(0, text.indexOf(' =='))
      // A section may have several etymologies; keep the one that is about the name.
      const block = text.split(/^=== ?(?=Etymology)/m).find((part) => GIVEN_NAME.test(part))
      if (!block) return []
      const lines = block.split('\n').map((line) => line.trim())
      const definition = lines.find((line) => /^(\([^)]*\) )?an? [^.]*\bgiven name\b/i.test(line)) ?? ''
      if (!definition) return []
      const etymology =
        lines.find((line) => /^(From|Borrowed|Transliteration|Anglicized|Anglicised|Derived|Variant|Latinized)\b/.test(line)) ?? ''
      return [{ section, etymology, definition }]
    })
}

function originOf({ etymology, definition }: Entry): string {
  return (
    definition.match(new RegExp(`given name (?:borrowed )?from (?:the )?(${LANGUAGE})`))?.[1] ??
    etymology.match(new RegExp(`(?:From|from|of) (${LANGUAGE})`))?.[1] ??
    ''
  )
}

/** Keeps a gloss short enough to quote. */
function tidy(meaning: string): string {
  const short = meaning.split(/[,;]/).slice(0, 2).join(',').trim().replace(/[.\s]+$/, '')
  return short.length > 60 ? '' : short
}

function meaningOf({ etymology, definition }: Entry): string {
  const stated = definition.match(/(?:which means|\bmeaning) ["“']?([^."”;(]+)/i)?.[1]
  if (stated) return tidy(stated)
  // Only the first sentence: later ones tend to discuss related names.
  const sentence = etymology.split(/\.\s+(?=[A-Z])/)[0]
  const glosses = Array.from(sentence.matchAll(/“([^”]+)”/g), (match) => match[1])
  if (!glosses.length) return ''
  return sentence.includes(' + ') ? glosses.map(tidy).filter(Boolean).join(' + ') : tidy(glosses[0])
}

export function parse(extract: string): Omit<Found, 'title'> | null {
  const all = entries(extract)
  const main = all.find((entry) => entry.section === 'English') ?? all[0]
  if (!main) return null
  const language = originOf(main)
  // Another language's entry may spell out the meaning, if it agrees on the origin.
  const meaning =
    meaningOf(main) ||
    all.filter((entry) => language && originOf(entry) === language).map(meaningOf).find(Boolean) ||
    ''
  return language || meaning ? { language, meaning } : null
}

/** "PRIYA" and "priya" are both looked up as "Priya". */
export function pageTitle(first: string): string {
  const same = first === first.toLocaleLowerCase() || first === first.toLocaleUpperCase()
  return same ? first.charAt(0).toLocaleUpperCase() + first.slice(1).toLocaleLowerCase() : first
}

/** Answers for this visit only. Names are never written to the browser's storage. */
const answered = new Map<string, Found | null>()

/** Resolves to null when there is nothing on file; rejects when the request fails. */
export async function lookup(first: string): Promise<Found | null> {
  const title = pageTitle(first)
  if (answered.has(title)) return answered.get(title)!
  const query = new URLSearchParams({
    action: 'query',
    prop: 'extracts',
    explaintext: '1',
    redirects: '1',
    titles: title,
    format: 'json',
    formatversion: '2',
    origin: '*',
  })
  // Give up after eight seconds. No cookies or referring address go with the request.
  const abort = new AbortController()
  const timer = setTimeout(() => abort.abort(), 8000)
  const response = await fetch(`https://en.wiktionary.org/w/api.php?${query}`, {
    signal: abort.signal,
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
  }).finally(() => clearTimeout(timer))
  if (!response.ok) throw new Error(`Wiktionary replied ${response.status}`)
  const data = await response.json()
  const facts = parse(data.query?.pages?.[0]?.extract ?? '')
  const found = facts ? { ...facts, title } : null
  answered.set(title, found)
  return found
}
