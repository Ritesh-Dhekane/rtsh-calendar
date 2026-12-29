#!/usr/bin/env node
// Writes festivals.js, every moving festival and fast from 2000 to 2100, and
// tithi-data.js, the Marathi month and tithi of every day. Worked out from the
// positions of the sun and moon, mostly as seen from New Delhi like the common panchangs.
// Run only when a rule changes: npm run generate
// Checked against Drik Panchang (2023-2027, 2029) and government holiday lists (2001-2026).
import { writeFileSync } from 'node:fs'
import * as A from 'astronomy-engine'
const { Body, Observer } = A
const DELHI = new Observer(28.6139, 77.209, 216)
const H = 36e5, DAY = 864e5, IST = 5.5 * H
const at = (ms) => new Date(ms)
const ms = (t) => t.date.getTime()
const mod = (x, n) => ((x % n) + n) % n
const memo = (f) => { const c = new Map(); return (k) => (c.has(k) || c.set(k, f(k)), c.get(k)) }
// A day is the UTC timestamp of its calendar date; dayOf gives the Indian date of a moment.
const dayOf = (t) => Math.floor((t + IST) / DAY) * DAY
const MUMBAI = new Observer(19.076, 72.8777, 14), KOCHI = new Observer(9.9312, 76.2673, 0)
const riseIn = (place) => memo((d) => ms(A.SearchRiseSet(Body.Sun, place, +1, at(d - IST), 1)))
const rise = riseIn(DELHI), riseMumbai = riseIn(MUMBAI), riseKochi = riseIn(KOCHI)
const set = memo((d) => ms(A.SearchRiseSet(Body.Sun, DELHI, -1, at(d - IST + 6 * H), 1)))
const moonrise = memo((d) => ms(A.SearchRiseSet(Body.Moon, DELHI, +1, at(d - IST + 12 * H), 2)))

// Sidereal zodiac (Lahiri)
const ayanamsa = (t) => { const y = (t - Date.UTC(2000, 0, 1, 12)) / (365.25 * DAY); return 23.85306 + (50.2788 * y + 0.000111 * y * y) / 3600 }
const sunLon = (t) => mod(A.SunPosition(at(t)).elon - ayanamsa(t), 360)
const sankranti = (sign, from) => ms(A.SearchSunLongitude(mod(sign * 30 + ayanamsa(from), 360), at(from), 40))

const phase = (deg, from, days = 35) => ms(A.SearchMoonPhase(deg, at(from), days))
const FROM = 1999, TO = 2101
const months = [] // { m: 1 Chaitra .. 12 Phalguna, start: new moon }
{
  let nm = phase(0, Date.UTC(FROM, 0, 1))
  while (nm < Date.UTC(TO, 2, 1)) {
    const next = phase(0, nm + 25 * DAY)
    const a = Math.floor(sunLon(nm) / 30), b = Math.floor(sunLon(next) / 30)
    if (mod(b - a, 12) > 1) throw new Error('kshaya month ' + at(nm).toISOString())
    months.push(a === b ? { m: mod(b + 1, 12) + 1, start: nm, leap: true } : { m: b + 1, start: nm })
    nm = next
  }
}
const tithi = (start, n) => [n === 1 ? start : phase((n - 1) * 12, start + (n - 2.5) * 0.9 * DAY, 8), phase(mod(n * 12, 360), start + (n - 1.5) * 0.9 * DAY, 8)]

const part = (i) => (d) => { const s = rise(d), l = (set(d) - s) / 5; return [s + l * (i - 1), s + l * i] }
const night = (d) => rise(d + DAY) - set(d)
const WINDOW = {
  mumbaiSunrise: (d) => [riseMumbai(d), riseMumbai(d) + 1],
  sunrise: (d) => [rise(d), rise(d) + 1],
  forenoon: (d) => [rise(d), (rise(d) + set(d)) / 2],
  midday: part(3), afternoon: part(4),
  evening: (d) => [set(d), set(d) + night(d) / 5],
  midnight: (d) => { const c = set(d) + night(d) / 2; return [c - night(d) / 30, c + night(d) / 30] },
  moonrise: (d) => [moonrise(d), moonrise(d) + 1],
  dawn: (d) => [rise(d) - 1.6 * H, rise(d)],
}
// The day whose window the tithi covers; `pick` settles two such days. With none, the day it ends.
function dayFor([a, b], win, pick = 'first') {
  if (typeof win === 'function') return win(a, b)
  const days = []
  for (let d = dayOf(a) - DAY; d <= dayOf(b) + DAY; d += DAY) {
    const [s, e] = WINDOW[win](d), share = (Math.min(b, e) - Math.max(a, s)) / (e - s)
    if (share > 0) days.push([d, Math.round(share * 50)])
  }
  if (!days.length) return dayOf(/sunrise/i.test(win) ? a : b) // at sunrise: a tithi between two sunrises
  if (pick === 'most') days.sort((x, y) => y[1] - x[1])
  return days[pick === 'last' ? days.length - 1 : 0][0]
}
const MUHURTAS_3 = 2.4 * H, GHATI = 0.4 * H
// The later day needs the tithi for a while after sunrise (or sunset), otherwise it is the day before.
const morning = (min) => (a, b) => { const d = dayOf(b); return b >= rise(d) + min ? d : d - DAY }
// Navratri starts on the first sunrise that still has two ghatis of the tithi, otherwise on the day the tithi begins.
const firstMorning = (a, b) => { for (let d = dayOf(a); d <= dayOf(b); d += DAY) if (rise(d) >= a && b >= rise(d) + 2 * GHATI) return d; return dayOf(a) }
const dusk = (a, b) => { const d = dayOf(b); return b >= set(d) + GHATI ? d : a < set(d - DAY) + night(d - DAY) / 5 ? d - DAY : d }
const byForenoon = (a, b) => { const d = dayOf(a); return a <= rise(d) + 7.2 * H ? d : d + DAY }
// The bonfire waits for Bhadra (first half of the full-moon tithi) unless that ends before midnight.
function bonfire(a, b) {
  const d = dayFor([a, b], 'evening', 'last'), bhadra = (a + b) / 2, next = d + DAY
  return bhadra > set(d) + night(d) / 2 && b >= rise(next) + (set(next) - rise(next)) * 7 / 8 ? next : d
}
// How far the moon is into Shravana, its star for both Dussehra and Onam (0 to 13.33 degrees = inside it).
const shravana = (t) => mod(A.EclipticGeoMoon(at(t)).lon - ayanamsa(t) - 280, 360)
// Dussehra moves to the second day when only that afternoon has the moon in Shravana.
function victory(a, b) {
  const d = dayFor([a, b], 'afternoon', 'most'), next = d + DAY, has = (x) => WINDOW.afternoon(x).some((t) => shravana(t) < 40 / 3)
  return b >= rise(next) + MUHURTAS_3 && has(next) && !has(d) ? next : d
}
// name, lunar month, tithi (16-30 = dark half), rule
const LUNAR = [
  ['Vasant Panchami', 11, 5, 'forenoon', 'first'],
  ['Maha Shivratri', 11, 29, 'midnight', 'first'],
  ['Holika Dahan', 12, 15, bonfire],
  ['Gudi Padwa / Ugadi', 1, 1, 'mumbaiSunrise', 'first'],
  ['Ram Navami', 1, 9, 'midday', 'last'],
  ['Mahavir Jayanti', 1, 13, 'sunrise', 'first'],
  ['Hanuman Jayanti', 1, 15, 'sunrise', 'first'],
  ['Akshaya Tritiya', 2, 3, morning(MUHURTAS_3)],
  ['Buddha Purnima', 2, 15, 'sunrise', 'first'],
  ['Vat Purnima', 3, 15, byForenoon],
  ['Rath Yatra', 4, 2, 'sunrise', 'first'],
  ['Ashadhi Ekadashi', 4, 11, 'sunrise', 'first'],
  ['Guru Purnima', 4, 15, 'sunrise', 'first'],
  ['Nag Panchami', 5, 5, 'sunrise', 'first'],
  ['Raksha Bandhan', 5, 15, morning(MUHURTAS_3)],
  ['Janmashtami', 5, 23, 'sunrise', 'first'],
  ['Pola', 5, 30, 'evening', 'first'],
  ['Ganesh Chaturthi', 6, 4, 'midday', 'most'],
  ['Anant Chaturdashi', 6, 14, 'sunrise', 'first'],
  ['Navratri begins', 7, 1, firstMorning],
  ['Dussehra', 7, 10, victory],
  ['Kojagiri Purnima', 7, 15, 'midnight', 'first'],
  ['Karwa Chauth', 7, 19, 'moonrise', 'first'],
  ['Dhanteras', 7, 28, dusk],
  ['Narak Chaturdashi', 7, 29, 'dawn', 'most'],
  ['Diwali (Lakshmi Pujan)', 7, 30, dusk],
  ['Diwali Padwa (Balipratipada)', 8, 1, 'sunrise', 'first'],
  ['Bhai Dooj (Bhaubeej)', 8, 2, 'afternoon', 'most'],
  ['Chhath Puja', 8, 6, 'sunrise', 'first'],
  ['Guru Nanak Jayanti', 8, 15, 'sunrise', 'first'],
]
const out = {}
const add = (name, d) => {
  const date = at(d).toISOString().slice(0, 10)
  if (date >= '2000' && date < '2101') (out[name] ??= []).push(date)
}
for (const { m, start, leap } of months) for (const [name, month, n, ...rule] of LUNAR) if (m === month && !leap) {
  const d = dayFor(tithi(start, n), ...rule)
  add(name, d)
  if (name === 'Holika Dahan') add('Holi (Dhulivandan)', d + DAY)
  if (name === 'Janmashtami') add('Dahi Handi', d + DAY)
}
for (let y = 2000; y <= 2100; y++) {
  const t = sankranti(9, Date.UTC(y, 0, 1)), d = t > set(dayOf(t)) ? dayOf(t) + DAY : dayOf(t)
  add('Lohri', d - DAY); add('Makar Sankranti', d); add('Pongal', d)
  const v = sankranti(0, Date.UTC(y, 3, 1)); add('Baisakhi', dayOf(v))
  // Onam: the moon in Shravana while the sun is in Simha
  const s = sankranti(4, Date.UTC(y, 7, 5)), e = sankranti(5, s + 20 * DAY), days = []
  const past = (x) => shravana(riseKochi(x))
  for (let x = dayOf(s); x < dayOf(e); x += DAY) if (riseKochi(x) > s && (past(x) < 40 / 3 || (past(x) > 340 && past(x + DAY) >= 40 / 3 && past(x + DAY) < 30))) days.push(x)
  add('Onam', days.at(-1))
  add('Parsi New Year', Date.UTC(2027, 7, 15) + (y - 2027) * 365 * DAY)
  const a = y % 19, b = y / 100 | 0, c = y % 100, h = (19 * a + b - (b >> 2) - ((b - ((b + 8) / 25 | 0) + 1) / 3 | 0) + 15) % 30, l = (32 + 2 * (b % 4) + 2 * (c >> 2) - h - (c % 4)) % 7, k = (a + 11 * h + 22 * l) / 451 | 0, q = h + l - 7 * k + 114
  const easter = Date.UTC(y, (q / 31 | 0) - 1, (q % 31) + 1)
  add('Good Friday', easter - 2 * DAY); add('Easter', easter)
}
// Fasts come twice (Ekadashi) or once (Sankashti) every lunar month, leap months included.
const fasts = { Ekadashi: [], 'Sankashti Chaturthi': [] }
const addFast = (name, d) => { const date = at(d).toISOString().slice(0, 10); if (date >= '2000' && date < '2101') fasts[name].push(date) }
// The household (Smarta) Ekadashi: of two sunrises the second, and the day before when Dwadashi has no sunrise to break the fast.
function ekadashi(start, n) {
  const d = dayFor(tithi(start, n), 'sunrise', 'last'), [a, b] = tithi(start, n + 1)
  return rise(d) >= a - DAY && rise(d) < a && rise(d + DAY) >= b ? d - DAY : d
}
for (const { start } of months) {
  addFast('Ekadashi', ekadashi(start, 11))
  addFast('Sankashti Chaturthi', dayFor(tithi(start, 19), 'moonrise'))
  addFast('Ekadashi', ekadashi(start, 26))
}
// Islamic months start the day after the new crescent can be seen from India (Yallop's test; the limit is
// tuned to the dates India announced). Real sightings can still differ by a day.
const VISIBLE = 0.01
function crescent(d) {
  const s = set(d), ml = ms(A.SearchRiseSet(Body.Moon, DELHI, -1, at(s - 2 * H), 2))
  if (ml <= s || ml > s + 6 * H) return -9
  const t = at(s + (ml - s) * 4 / 9)
  const p = (body) => { const e = A.Equator(body, t, DELHI, true, true); return { ...A.Horizon(t, DELHI, e.ra, e.dec), dist: e.dist, vec: e.vec } }
  const sun = p(Body.Sun), moon = p(Body.Moon), arcv = moon.altitude - sun.altitude
  const w = (0.27245 * Math.asin(6378.14 / 384400) * 180 / Math.PI * 60) * (384400 / (moon.dist * 149597870.7)) * (1 - Math.cos(A.AngleBetween(sun.vec, moon.vec) * Math.PI / 180))
  return (arcv - (11.8371 - 6.3226 * w + 0.7319 * w * w - 0.1018 * w ** 3)) / 10
}
{
  const ref = phase(0, Date.UTC(2027, 2, 1)) // Shawwal (10th month) of 1448
  let nm = phase(0, Date.UTC(1999, 0, 1))
  while (nm < Date.UTC(TO, 1, 1)) {
    const k = Math.round((nm - ref) / (29.530589 * DAY)), m = mod(9 + k, 12) + 1
    const f = { 10: ['Eid al-Fitr', 0], 12: ['Eid al-Adha (Bakrid)', 9], 1: ['Muharram', 9], 3: ['Eid-e-Milad', 11] }[m]
    if (f) { let d = dayOf(nm); while (crescent(d) < VISIBLE) d += DAY; add(f[0], d + DAY + f[1] * DAY) }
    nm = phase(0, nm + 25 * DAY)
  }
}

// 2027 uses the announced government dates.
const OFFICIAL = { 'Lohri': '2027-01-14', 'Makar Sankranti': '2027-01-14' }
for (const name in OFFICIAL) out[name] = out[name].map((d) => (d.startsWith('2027') ? OFFICIAL[name] : d))

const HOLIDAYS = new Set(['Maha Shivratri', 'Eid al-Fitr', 'Holi (Dhulivandan)', 'Good Friday', 'Gudi Padwa / Ugadi', 'Ram Navami', 'Mahavir Jayanti', 'Eid al-Adha (Bakrid)', 'Buddha Purnima', 'Muharram', 'Parsi New Year', 'Eid-e-Milad', 'Ganesh Chaturthi', 'Dussehra', 'Diwali (Lakshmi Pujan)', 'Diwali Padwa (Balipratipada)', 'Guru Nanak Jayanti'])
const MOON = new Set(['Eid al-Fitr', 'Eid al-Adha (Bakrid)', 'Muharram', 'Eid-e-Milad'])
const rows = Object.keys(out).map((n) => '  ' + JSON.stringify({ n, ...(HOLIDAYS.has(n) && { hol: true }), ...(MOON.has(n) && { moon: true }), d: out[n].map((d) => d.replaceAll('-', '')).join(' ') }))
const fastRows = Object.keys(fasts).map((n) => '  ' + JSON.stringify({ n, d: fasts[n].map((d) => d.replaceAll('-', '')).join(' ') }))
writeFileSync(new URL('festivals.js', import.meta.url), `// Made by generate.mjs. hol = public holiday in Maharashtra, moon = may be a day off.\nexport const MOVING = [\n${rows.join(',\n')},\n];\nexport const FASTS = [\n${fastRows.join(',\n')},\n];\n`)

// Marathi calendar: the tithi at Mumbai's sunrise, one letter a day (A = Shukla 1, O = Purnima, d = Amavasya),
// and the first day of each month (new moon to new moon; + marks an Adhik month).
const ymd = (d) => at(d).toISOString().slice(0, 10).replaceAll('-', '')
const letters = {}
for (let d = Date.UTC(2000, 0, 1); d < Date.UTC(2101, 0, 1); d += DAY) {
  const n = Math.floor(A.MoonPhase(at(riseMumbai(d))) / 12) + 1
  letters[ymd(d).slice(0, 4)] = (letters[ymd(d).slice(0, 4)] ?? '') + String.fromCharCode(n <= 26 ? 64 + n : 70 + n)
}
const first = (nm) => (riseMumbai(dayOf(nm)) >= nm ? dayOf(nm) : dayOf(nm) + DAY)
writeFileSync(new URL('tithi-data.js', import.meta.url), `// Made by generate.mjs, which explains the format.\nexport const TITHI = ${JSON.stringify(letters, null, 1)};\nexport const MARATHI_MONTHS = '${months.map(({ m, start, leap }) => `${ymd(first(start))}:${m}${leap ? '+' : ''}`).join(' ')}';\n`)
