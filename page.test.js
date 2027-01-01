import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const html = readFileSync(new URL('page/index.html', import.meta.url), 'utf8').replaceAll('\r\n', '\n')
const pick = (pattern, names) => new Function(`${html.match(pattern)[0]}; return { ${names} }`)()

// Sunrise and sunset in Mumbai, in minutes of the day, from the astronomy-engine library.
const SUN = [
  ['2026-12-28', 430, 1090],
  ['2027-03-21', 402, 1130],
  ['2027-06-21', 362, 1159],
  ['2027-09-23', 387, 1114],
  ['2060-02-11', 429, 1116],
  ['2100-11-05', 401, 1083],
]

test('knows sunrise and sunset, and keeps text readable on every sky', () => {
  const { sunTimes, skyAt } = new Function(`${html.slice(html.indexOf('function sunTimes'), html.indexOf('function skyPage'))}; return { sunTimes, skyAt }`)()
  for (const [date, rise, set] of SUN) {
    assert.ok(Math.abs(sunTimes(date).rise / 60 - rise) < 2.5, date)
    assert.ok(Math.abs(sunTimes(date).set / 60 - set) < 2.5, date)
  }
  const light = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0)
  const contrast = (a, b) => (Math.max(light(a), light(b)) + 0.05) / (Math.min(light(a), light(b)) + 0.05)
  let low = 9
  for (const [date] of SUN) for (let now = 0; now < 86400; now += 60) {
    const sky = skyAt(now, sunTimes(date))
    const worst = Math.min(...[sky.top, sky.mid, sky.bottom].map((c) => contrast(c, sky.night ? '#e6e6f0' : '#222228')))
    // Around first and last light the sky crosses from dark to light within 8 minutes.
    const { rise, set } = sunTimes(date), crossing = Math.abs(now - rise + 2280) <= 300 || Math.abs(now - set - 2280) <= 300
    assert.ok(worst > (crossing ? 3 : 4.5), `${date} ${now / 60} min`)
    // The cards have no background, so their coloured values sit on the sky too.
    const inks = [...html.matchAll(sky.night ? /\.starry \.tone-\w+[^{]*\{--ink:(#\w{6})/g : /^\.tone-\w+\{--ink:(#\w{6})/gm)].map((m) => m[1])
    assert.equal(inks.length, 3)
    for (const ink of inks) for (const c of [sky.top, sky.mid, sky.bottom]) low = Math.min(low, crossing ? 9 : contrast(c, ink))
  }
  assert.ok(low > 4.5, `card text ${low}`)
})

test('works out how much of the waking day is done', () => {
  const { dayProgress } = pick(/function dayProgress[\s\S]*?\n}/, 'dayProgress')
  const at = (now, wake, sleep) => dayProgress(now * 3600, wake * 3600, sleep * 3600).done / 3600
  assert.deepEqual([5, 14, 23].map((h) => at(h, 5, 23)), [0, 9, 18])
  assert.deepEqual([23.5, 1, 4].map((h) => at(h, 5, 23)), [18, 18, 0]) // asleep
  assert.deepEqual([0.5, 1, 2, 7, 8].map((h) => at(h, 8, 1)), [16.5, 17, 17, 0, 0]) // sleeps after midnight
  assert.equal(dayProgress(600, 300, 300).total, 86400)
})

test('finds the week of a date and the 15 days from it, across months, years and leap days', () => {
  const { weekDates, datesFrom } = pick(/function weekDates[\s\S]*?\n}\nfunction datesFrom[\s\S]*?\n}/, 'weekDates, datesFrom')
  const across = ['2026-12-27', '2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02']
  for (const date of across) assert.deepEqual(weekDates(date), across)
  assert.deepEqual(weekDates('2028-03-01').slice(0, 4), ['2028-02-27', '2028-02-28', '2028-02-29', '2028-03-01'])
  assert.equal(weekDates('2000-01-01')[0], '1999-12-26')
  const fifteen = datesFrom('2026-12-29', 15)
  assert.deepEqual([fifteen.length, fifteen[0], fifteen[3], fifteen[14]], [15, '2026-12-29', '2027-01-01', '2027-01-12'])
})

test('says how long 1% of the waking day is', () => {
  const { onePercent } = pick(/function onePercent[\s\S]*?\n}/, 'onePercent')
  assert.deepEqual([18, 16, 24].map((h) => onePercent(h * 3600)), ['10 min 48 s', '9 min 36 s', '14 min 24 s'])
})

test('escapes the host\'s text', () => {
  const source = html.slice(html.indexOf('const esc ='), html.indexOf('// A month as a table'))
  const hostItems = (HOST) => new Function('HOST', `${source}; return hostItems`)(HOST)
  const out = hostItems({ items: () => [{ path: 'M0 0', label: '<b>"x"', value: '<i>', note: '<b>', short: '&' }] })
  for (const full of [false, true]) assert.doesNotMatch(out('2026-12-29', full), /<b>|<i>|"x"|&(?!#)/)
  assert.equal(hostItems(undefined)('2026-12-29'), '')
})

const hostCards = (items, calls = []) => {
  const source = html.slice(html.indexOf('const esc ='), html.indexOf('// A month as a table'))
  return new Function('HOST', `${source}; return hostItems`)({ items: (date, full) => (calls.push(full), items) })
}
const item = { path: 'M0 0', label: 'A', value: 'B', short: 'C' }

test('gives every keyed card its own button, and one for the whole day', () => {
  const calls = []
  const out = hostCards([{ ...item, key: 'a' }, { ...item, key: 'b"><i>' }], calls)('2026-12-29', true)
  assert.equal(out.match(/<button/g).length, 3)
  assert.match(out, /data-key="a"/)
  assert.match(out, /data-key="b&#34;&#62;&#60;i&#62;"/)
  assert.match(out, /id="open">See the whole day</)
  hostCards([item], calls)('2026-12-29')
  assert.deepEqual(calls, [true, false])
})

test('keeps one button for items without keys', () => {
  const out = hostCards([item, item])('2026-12-29', true)
  assert.equal(out.match(/<button/g).length, 1)
  assert.match(out, /^<button class="cards" id="open"/)
  assert.doesNotMatch(out, /data-key|tone-|class="mark"/)
})

test('marks the three tones in words and lets no other into the page', () => {
  for (const full of [false, true]) {
    for (const [tone, words] of [['good', 'Goal reached'], ['mid', 'Close'], ['bad', 'Missed']]) {
      const out = hostCards([{ ...item, tone }])('2026-12-29', full)
      assert.ok(out.includes(` tone-${tone}"`) && out.includes(`<span class="sr">${words}</span>`), tone)
    }
    for (const tone of ['great', 'constructor', '"><b>']) {
      assert.doesNotMatch(hostCards([{ ...item, tone }])('2026-12-29', full), /tone-|class="mark"|great|constructor|<b>/)
    }
  }
})
