// Fixtures are short excerpts of Wiktionary entries (CC BY-SA 4.0).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { pageTitle, parse } from '../src/wiktionary.ts'

const section = (language: string, etymology: string, definition: string) =>
  `\n== ${language} ==\n\n=== Etymology ===\n${etymology}\n\n=== Proper noun ===\n\n${definition}\n`

test('reads a stated meaning', () => {
  const entry = section('English', 'From Sanskrit प्रिया (priyā). Doublet of Frigg.', 'A female given name from India. A common Hindu female name which means beloved. It is usually used with another name.')
  assert.deepEqual(parse(entry), { language: 'Sanskrit', meaning: 'beloved' })
})

test('leaves the meaning empty rather than guess', () => {
  const entry = section('English', 'Borrowed from Hindi अर्जुन (arjun).', 'A male given name from Sanskrit used in India.')
  assert.deepEqual(parse(entry), { language: 'Sanskrit', meaning: '' })
})

test('borrows a meaning only from an entry with the same origin', () => {
  const english = '\n== English ==\n\n=== Proper noun ===\n\nA male given name from Arabic: alternative spelling of Muhammad.\n'
  const norwegian = section('Norwegian Bokmål', 'Borrowed from Arabic مُحَمَّد (muḥammad, “praised, commendable”), through a Latin-script transliteration. The root is “praise”.', 'a male given name from Arabic')
  assert.deepEqual(parse(english + norwegian), { language: 'Arabic', meaning: 'praised, commendable' })
})

test('ignores pages with no given name', () => {
  assert.equal(parse(section('English', 'From Latin tabula (“board”).', 'A piece of furniture.')), null)
  assert.equal(parse(''), null)
})

test('normalises the page title', () => {
  assert.equal(pageTitle('PRIYA'), 'Priya')
  assert.equal(pageTitle('McKenzie'), 'McKenzie')
})
