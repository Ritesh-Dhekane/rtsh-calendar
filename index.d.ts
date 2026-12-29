export type Day = {
  /** Name, e.g. "Diwali (Lakshmi Pujan)" */
  n: string
  /** Date as YYYY-MM-DD */
  d: string
  /** Public holiday in Maharashtra */
  hol?: boolean
  /** Depends on sighting the moon, may be a day off */
  moon?: boolean
}
/** Festivals and holidays of a year (2000 to 2100), in date order. */
export function festivalsOf(year: number | string): Day[]
/** Ekadashi and Sankashti Chaturthi of a year (2000 to 2100), in date order. */
export function fastsOf(year: number | string): Day[]
/** Festivals and holidays on a YYYY-MM-DD date. */
export function festivalsOn(date: string): Day[]
/** Fasts on a YYYY-MM-DD date. */
export function fastsOn(date: string): Day[]
