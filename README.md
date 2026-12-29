# rtsh-calendar

Indian festivals, fasts, tithis and Marathi months for any date from 2000 to 2100. Plain JavaScript, no dependencies, no UI.

```sh
npm i github:Ritesh-Dhekane/rtsh-calendar#v1.0.0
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

`npm test` checks the data against published dates. `npm run generate` works the data out again; run it only when a rule in `generate.mjs` changes.
