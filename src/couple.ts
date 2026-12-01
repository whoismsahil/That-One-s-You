/** The easter egg: "Sahil loves Naureen" draws two skies with a pixel heart between. */

/** The two names, or null. "Love" alone is left out because it is also a surname. */
export function couple(name: string): [string, string] | null {
  const match = name.trim().match(/^(.+?)(?:\s+loves\s+|\s*(?:♥|❤️?|<3)\s*)(.+)$/i)
  if (!match) return null
  const pair: [string, string] = [match[1].trim(), match[2].trim()]
  return pair.every((part) => /[\p{L}\p{N}]/u.test(part)) ? pair : null
}

/** The pixel heart, drawn in a 154 unit square. The page carries the same path in index.html. */
export const HEART_BOX = 154
export const HEART_PATH =
  'M82.9091 130.841H71.0909V119.761H59.2727V109.42H47.4545V98.3409H35.6364V88H23.8182V76.1818H12V44.4205H23.8182V34.0795H35.6364V23H59.2727V34.0795H71.0909V44.4205H82.9091V34.0795H94.7273V23H118.364V34.0795H130.182V44.4205H142V76.1818H130.182V88H118.364V98.3409H106.545V109.42H94.7273V119.761H82.9091V130.841Z'
