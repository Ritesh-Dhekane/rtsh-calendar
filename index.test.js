import test from 'node:test'
import assert from 'node:assert/strict'
import { MOVING, FASTS } from './festivals.js'
import { TITHI, MARATHI_MONTHS } from './tithi-data.js'
import { festivalsOf, festivalsOn, fastsOf, fastsOn } from './index.js'
import { tithiOn } from './tithi.js'

const dates = (name) => MOVING.find((x) => x.n.startsWith(name)).d.split(' ')
const real = (x) => new Date(`${x.slice(0, 4)}-${x.slice(4, 6)}-${x.slice(6)}`).toISOString().slice(0, 10).replaceAll('-', '') === x

test('has every moving festival in every year from 2000 to 2100', () => {
  assert.equal(MOVING.length, 44)
  for (const { n, d } of MOVING) {
    const list = d.split(' ')
    assert.ok(list.every(real), n)
    assert.deepEqual(list, [...list].sort(), n)
    assert.equal(new Set(list.map((x) => x.slice(0, 4))).size, 101, n)
  }
})

test('matches published festival dates', () => {
  for (const [name, ...days] of [
    ['Diwali (', '20231112', '20241101', '20251020', '20261108', '20271029'],
    ['Gudi Padwa', '20080406', '20230322', '20240409', '20250330', '20260319', '20270407'],
    ['Holi (', '20230308', '20240325', '20250314', '20260304', '20270322'],
    ['Ganesh Chaturthi', '20230919', '20240907', '20250827', '20260914', '20270904'],
    ['Eid al-Fitr', '20230422', '20240411', '20250331', '20260321', '20270310'],
    ['Muharram', '20270616'],
    ['Makar Sankranti', '20270114'],
  ]) for (const day of days) assert.ok(dates(name).includes(day), `${name} ${day}`)
})

// Drik Panchang, New Delhi, every date of 2026 and 2027
const PUBLISHED = {
  Ekadashi: '0114 0129 0213 0227 0315 0329 0413 0427 0513 0527 0611 0625 0710 0725 0809 0823 0907 0922 1006 1022 1105 1120 1204 1220 | 0103 0118 0202 0217 0304 0318 0402 0417 0502 0516 0601 0614 0630 0714 0729 0812 0828 0911 0926 1011 1025 1110 1124 1209 1223',
  'Sankashti Chaturthi': '0106 0205 0306 0405 0505 0603 0703 0802 0831 0929 1029 1127 1226 | 0125 0224 0325 0424 0523 0622 0722 0820 0919 1018 1117 1216',
}
test('matches published fasts', () => {
  for (const [name, text] of Object.entries(PUBLISHED)) text.split(' | ').forEach((list, i) => {
    assert.deepEqual(fastsOf(2026 + i).filter((x) => x.n === name).map((x) => x.d.slice(5).replace('-', '')), list.split(' '), `${name} ${2026 + i}`)
  })
})

test('spaces the fasts evenly across all years', () => {
  for (const [name, min, max] of [['Ekadashi', 13, 17], ['Sankashti Chaturthi', 28, 31]]) {
    const list = FASTS.find((x) => x.n === name).d.split(' ')
    assert.ok(list.every(real))
    const day = (x) => Date.UTC(+x.slice(0, 4), +x.slice(4, 6) - 1, +x.slice(6)) / 864e5
    for (let i = 1; i < list.length; i++) {
      const gap = day(list[i]) - day(list[i - 1])
      assert.ok(gap >= min && gap <= max, `${name} ${list[i]}: ${gap} days`)
    }
  }
})

test('gives every day a tithi and names the Marathi months', () => {
  for (let y = 2000; y <= 2100; y++) assert.equal(TITHI[y].length, y % 4 === 0 && y !== 2100 ? 366 : 365, String(y))
  assert.match(Object.values(TITHI).join(''), /^[A-Za-d]+$/)
  // The Marathi new year is Gudi Padwa, or the day before when Shukla 1 falls between two sunrises, as in 2007.
  const list = MARATHI_MONTHS.split(' ')
  const newYears = list.filter((x) => /:1$/.test(x)).map((x) => x.slice(0, 8))
  for (const d of dates('Gudi Padwa')) assert.ok(newYears.some((x) => x === d || +x === +d + 1), d)
  const leap = list.filter((x) => x.endsWith('+') && x > '2000' && x < '2032').map((x) => `${x.slice(0, 4)}:${x.slice(9, -1)}`)
  assert.deepEqual(leap, ['2001:7', '2004:5', '2007:3', '2010:2', '2012:6', '2015:4', '2018:3', '2020:7', '2023:5', '2026:3', '2029:1', '2031:6'])
})

test('looks up one date', () => {
  assert.deepEqual(festivalsOn('2027-10-29'), [{ n: 'Diwali (Lakshmi Pujan)', hol: true, d: '2027-10-29' }])
  assert.deepEqual(fastsOn('2027-01-03'), [{ n: 'Ekadashi', d: '2027-01-03' }])
  assert.deepEqual(festivalsOn('2027-01-05'), [])
  assert.equal(tithiOn('2027-04-07').month, 'Chaitra')
  assert.equal(tithiOn('1999-12-31'), null)
})
