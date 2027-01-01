# rtsh-calendar

Indian festivals, fasts, tithis and Marathi months for any date from 2000 to 2100. Plain JavaScript, no dependencies. It also has a calendar page (year, month, week, 15 days and day) that apps can show.

```sh
npm i github:Ritesh-Dhekane/rtsh-calendar#v1.2.0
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
  // full is true for the day view's cards, false for the small items in the month, week and 15-day views.
  items: (date, full) => [{
    key: 'gym',          // optional: with keys, each card in the day view is its own button
    path: 'M7 6v12M17 6v12M7 12h10', // a 24 x 24 stroke icon
    label: 'Gym',
    value: 'Back, Abs',  // large text on the card
    note: '45 min',      // optional small text
    short: 'BK AB',      // text in the date's box
    tone: 'good',        // optional: 'good', 'mid' or 'bad'
  }],
  open: (date, key) => {}, // a card was clicked; no key from "See the whole day" or from cards without keys
  maximized: false,        // optional, with toggleMax
  toggleMax() {},          // optional: makes the full screen button Maximize / Restore
}
```

- A tone colours the card or item green, amber or red and adds a tick, tilde or cross, read out as "Goal reached", "Close" or "Missed". Any other value is ignored.
- With `toggleMax`, the button, the F key and (when maximized) Escape call it, on iPhones too. The page only asks: resize the frame with CSS, since moving an iframe in the DOM reloads it. Keep the same `calendarHost` object and keep `maximized` current on it; the page reads it after a toggle, on resize and each second.

With a host, the page also shows fasts, its 15 days end today instead of starting today, and it opens in the host's theme.

`npm test` checks the data against published dates. `npm run generate` works the data out again; run it only when a rule in `generate.mjs` changes.
