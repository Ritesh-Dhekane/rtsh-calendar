# rtsh-calendar

Indian festivals, fasts, tithis and Marathi months for any date from 2000 to 2100. Plain JavaScript, no dependencies. It also has a calendar page (year, month, week, 15 days and day) that apps can show.

```sh
npm i github:Ritesh-Dhekane/rtsh-calendar#v1.1.1
```

```js
import { festivalsOn, fastsOn, festivalsOf, fastsOf } from 'rtsh-calendar'
import { tithiOn } from 'rtsh-calendar/tithi'

festivalsOn('2027-10-29') // [{ n: 'Diwali (Lakshmi Pujan)', hol: true, d: '2027-10-29' }]
fastsOn('2027-01-03')     // [{ n: 'Ekadashi', d: '2027-01-03' }]
festivalsOf(2027)         // the whole year, in date order
tithiOn('2027-04-07')     // { n, count, paksha, full, text, month: 'Chaitra', first }
```

- `hol`: public holiday in Maharashtra. Outside 2027 these are expected, not official.
- `moon`: depends on sighting the moon, may be a day off.
- Fasts are Ekadashi (the household, Smarta day) and Sankashti Chaturthi, for New Delhi.
- The tithi is the one at Mumbai's sunrise. It is a separate import because its data is 52 kB.

## The page

`npx rtsh-calendar public/calendar` copies the page and its data into a folder your app serves. Run it before dev and build, and keep the folder out of git.

To add your own icons to each day, show the page in an iframe on the same origin and set `calendarHost` on the iframe element before it loads:

```js
iframe.calendarHost = {
  dark: false,
  // path: a 24 x 24 stroke icon. short: text in the date's box. value and note: large and small text on the day view's card.
  items: (date) => [{ path: 'M7 6v12M17 6v12M7 12h10', label: 'Gym', value: 'Back, Abs', note: '45 min', short: 'BK AB' }],
  open: (date) => {}, // the cards in the day view were clicked
}
```

With a host, the page also shows fasts, its 15 days end today instead of starting today, and it opens in the host's theme.

`npm test` checks the data against published dates. `npm run generate` works the data out again; run it only when a rule in `generate.mjs` changes.
