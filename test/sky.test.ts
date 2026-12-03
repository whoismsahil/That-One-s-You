import { test } from 'node:test'
import assert from 'node:assert/strict'
import { constellation, crosses, letters, MAX_LETTERS } from '../src/sky.ts'
import { myth, remember, unknownName } from '../src/myth.ts'
import { flavourOf } from '../src/playful.ts'
import { couple } from '../src/couple.ts'
import { NAMES } from '../src/names.ts'

const names = ['A', 'Bo', 'Priya', 'Arjun', 'Maximiliano', 'Anna Maria Lopez', 'aaaaaaaaaaaaaaaaaa', 'प्रिया', 'Zoë']
for (let i = 0; i < 500; i++) names.push(`n${(i * 2654435761).toString(36)}`)

test('same name, same sky, regardless of case', () => {
  assert.deepEqual(constellation('Priya'), constellation('Priya'))
  assert.deepEqual(constellation('priya').edges, constellation('PRIYA').edges)
  assert.deepEqual(myth('Priya'), myth('Priya'))
})

test('typing keeps each star the same colour and brightness', () => {
  const full = constellation('Maximiliano').stars
  constellation('Maximi').stars.forEach((s, i) => assert.deepEqual([s.color, s.magnitude], [full[i].color, full[i].magnitude]))
})

// Distances between stars in order, scaled: equal for figures that look alike, however turned or sized.
const shape = (name: string) => {
  const { stars } = constellation(name)
  const d = stars.flatMap((a, i) => stars.slice(i + 1).map((b) => Math.hypot(a.x - b.x, a.y - b.y)))
  const mean = d.reduce((t, v) => t + v, 0) / d.length
  return d.map((v) => v / mean)
}
const difference = (a: number[], b: number[]) => a.reduce((t, v, i) => t + Math.abs(v - b[i]), 0) / a.length

test('names that start alike draw different figures', () => {
  for (const [a, b] of [['Pavan', 'Pawan'], ['Priya', 'Priyu'], ['Sahil', 'Sahir'], ['Arjun', 'Arjan']])
    assert.ok(difference(shape(a), shape(b)) > 0.08, `${a} / ${b}`)
  const long = constellation('Pavani').stars
  const moved = constellation('Pavan').stars.filter((s, i) => Math.hypot(s.x - long[i].x, s.y - long[i].y) > 20)
  assert.ok(moved.length >= 3)
})

test('no two names share a figure', () => {
  const five = Array.from({ length: 600 }, (_, i) => {
    let n = i * 7919 + 13
    return Array.from({ length: 5 }, () => 'abcdefghijklmnopqrstuvwxyz'[(n = (n * 31 + 17) % 99991) % 26]).join('')
  })
  const shapes = [...new Set(five)].map(shape)
  let closest = Infinity
  let alike = 0
  shapes.forEach((a, i) =>
    shapes.slice(i + 1).forEach((b) => {
      const d = difference(a, b)
      closest = Math.min(closest, d)
      if (d < 0.05) alike++
    }),
  )
  const pairs = (shapes.length * (shapes.length - 1)) / 2
  console.log(`five-letter figures: ${shapes.length}, closest pair ${closest.toFixed(4)}, near-alike pairs ${((alike / pairs) * 100).toFixed(3)}%`)
  assert.ok(closest > 0.001)
})

test('figures are connected, uncrossed and well spaced', () => {
  for (const name of names) {
    const { stars, edges } = constellation(name)
    assert.ok(stars.length >= 5 && stars.length <= MAX_LETTERS, name)

    const seen = new Set([0])
    for (let n = 0; n < stars.length; n++)
      for (const e of edges) if (seen.has(e.from) || seen.has(e.to)) seen.add(e.from).add(e.to)
    assert.equal(seen.size, stars.length, `connected: ${name}`)

    for (const a of edges)
      for (const b of edges)
        if (a !== b) assert.ok(!crosses(stars[a.from], stars[a.to], stars[b.from], stars[b.to]), `crossing: ${name}`)

    stars.forEach((a, i) =>
      stars.slice(i + 1).forEach((b) => assert.ok(Math.hypot(a.x - b.x, a.y - b.y) >= 60, `spacing: ${name}`)),
    )
    assert.equal(new Set(stars.map((s) => s.designation)).size, stars.length)
  }
})

test('empty and symbol-only input draws nothing', () => {
  assert.equal(constellation('  !! ').stars.length, 0)
  assert.equal(letters('Anna-Maria 2').join(''), 'AnnaMaria2')
})

test('figures are shapes, not straight lines', () => {
  // Ratio of the thinnest to the widest spread of the stars: 0 is a straight line.
  const thickness = (name: string) => {
    const { stars } = constellation(name)
    const mean = (f: (s: (typeof stars)[number]) => number) => stars.reduce((t, s) => t + f(s), 0) / stars.length
    const mx = mean((s) => s.x)
    const my = mean((s) => s.y)
    const xx = mean((s) => (s.x - mx) ** 2)
    const yy = mean((s) => (s.y - my) ** 2)
    const xy = mean((s) => (s.x - mx) * (s.y - my))
    const d = Math.hypot((xx - yy) / 2, xy)
    return Math.sqrt(Math.max(0, (xx + yy) / 2 - d) / ((xx + yy) / 2 + d))
  }
  const flat = names.filter((n) => thickness(n) < 0.15)
  console.log('near-straight figures:', flat.length, 'of', names.length, flat.slice(0, 8))
  assert.ok(flat.length / names.length < 0.05)
})

test('known names carry their history; unknown ones claim none', () => {
  assert.equal(myth('sahil').name, 'Sahil')
  assert.equal(myth('sahil').epithet, 'Shore Keeper')
  assert.equal(myth('Sahil Kumar').language, 'Arabic')
  assert.equal(myth('Qwzx').meaning, '')
  for (const [name, record] of NAMES) assert.ok(record.legend && record.epithet.startsWith('the '), name)
})

test('names on file each have their own tagline', () => {
  const titles = [...NAMES.values()].map((record) => record.epithet)
  assert.equal(new Set(titles).size, titles.length)
})

test('unlisted names rarely share a tagline', () => {
  // Letters only, so none of these reads as a username.
  const sample = Array.from({ length: 300 }, (_, i) => `Zq${(i * 7919).toString(26).replace(/\d/g, (d) => 'qrstuvwxyz'[Number(d)])}`)
  const epithets = new Set(sample.map((n) => myth(n).epithet))
  assert.ok(epithets.size >= 298, `only ${epithets.size} titles for 300 names`)
  for (const n of sample) assert.doesNotMatch(myth(n).story, /\{n\}|undefined/)
})

test('legends follow the meaning', () => {
  const story = (name: string, meaning: string) => {
    remember(name, { language: 'Test', meaning, title: name })
    return myth(name)
  }
  assert.match(story('Qabo', 'morning sun').epithet, /Dawn|Sunrise|Morning|First Light/)
  assert.match(story('Qadu', 'brave warrior').epithet, /Unshaken|Guard|Warrior|Shield/)
  assert.match(story('Qafi', 'God is gracious').epithet, /Wish|Blessing|Heaven|Candle/)
  assert.ok(story('Qagu', 'wheelwright').story.startsWith('Qagu '))
})

test('names made for fun get playful legends and stay on the device', () => {
  assert.equal(flavourOf('Hilly Billy'), 'rhyme')
  assert.equal(flavourOf('xx_Rocket99'), 'numbers')
  assert.equal(flavourOf('Sooooo'), 'stretched')
  assert.equal(flavourOf('Lulu'), 'echo')
  assert.equal(flavourOf('Zxcvb'), 'mash')
  for (const real of ['Priya Sharma', 'Mohammad Sahil', 'Siobhan', 'Anna Maria Lopez', 'Ravi Devi']) assert.equal(flavourOf(real), null, real)
  assert.equal(unknownName('Hilly Billy'), '')
  assert.match(myth('Hilly Billy').epithet, /^(Rhyme-Time|Jingle|Two-Beat|Poet Laureate|Sing-Song|Catchy) /)
  assert.equal(myth('Sahil').epithet, 'Shore Keeper')
})

test('one letter gets companions and a legend about being just a letter', () => {
  const { stars } = constellation('S')
  assert.equal(stars.length, 5)
  assert.equal(stars.filter((star) => !star.letter).length, 4)
  assert.match(myth('s').epithet, /Letter/)
  assert.match(myth('s').story, /letter/)
  assert.match(myth('s').story, /\bS\b/)
  assert.doesNotMatch(myth('s').story, /\{/)
  assert.match(myth('7').story, /number/)
  assert.doesNotMatch(myth('李').epithet, /Letter/)
})

test('two names joined by loves draw two skies and a heart', () => {
  const both = constellation('Sahil loves Naureen')
  assert.equal(both.stars.length, constellation('Sahil').stars.length + constellation('Naureen').stars.length)
  assert.ok(both.heart)
  assert.equal(new Set(both.stars.map((s) => s.key)).size, both.stars.length)
  const first = constellation('Sahil').stars.length
  const stacked = constellation('Sahil loves Naureen', true).stars
  assert.ok(Math.max(...stacked.slice(0, first).map((s) => s.y)) < Math.min(...stacked.slice(first).map((s) => s.y)))
  assert.equal(myth('sahil loves naureen').name, 'Sahil loves Naureen')
  assert.equal(unknownName('Zubin loves Amara'), '')
  for (const text of ['Courtney Love Smith', 'Sahil loves', 'Gloves Smith']) assert.equal(couple(text), null, text)
  assert.deepEqual(couple('Sahil <3 Naureen'), ['Sahil', 'Naureen'])
})

test('a pair is balanced about the heart', () => {
  for (const text of ['Romeo loves Juliette', 'Bo loves Maximiliano', 'Sahil loves Naureen', 'Al loves Alexandrina']) {
    const { stars, heart } = constellation(text)
    const first = constellation(couple(text)![0]).stars.length
    const centre = (part: typeof stars) => {
      const xs = part.map((s) => s.x)
      const ys = part.map((s) => s.y)
      return { x: (Math.min(...xs) + Math.max(...xs)) / 2, y: (Math.min(...ys) + Math.max(...ys)) / 2 }
    }
    const a = centre(stars.slice(0, first))
    const b = centre(stars.slice(first))
    assert.ok(Math.abs(a.x + b.x - heart!.x * 2) < 1 && Math.abs(a.y - b.y) < 1, text)
    assert.ok(stars.every((s) => Math.abs(s.x) >= 70 && Math.abs(s.x) <= 416 && Math.abs(s.y) <= 141), text)
    // Neither side is left much narrower than the other.
    const width = (part: typeof stars) => Math.max(...part.map((s) => s.x)) - Math.min(...part.map((s) => s.x))
    const [wa, wb] = [width(stars.slice(0, first)), width(stars.slice(first))]
    assert.ok(Math.min(wa, wb) / Math.max(wa, wb) > 0.7, `${text}: ${Math.round(wa)} vs ${Math.round(wb)}`)
  }
})

test('only the first letter is bright enough to be ringed', () => {
  for (const name of names.slice(0, 200))
    constellation(name).stars.forEach((star, i) => assert.equal(star.magnitude < 1.3, i === 0, `${name} star ${i}`))
})
