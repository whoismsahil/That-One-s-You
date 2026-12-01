/**
 * Cleans a name that arrived from outside (a shared link): drops control characters
 * and shortens it without cutting an emoji or other wide character in half.
 */
export function cleanName(raw: string, max: number): string {
  let out = ''
  for (const character of raw.replace(/[\p{Cc}\p{Cs}]/gu, '')) {
    if (out.length + character.length > max) break
    out += character
  }
  return out
}
