export type Tithi = {
  /** 1 to 30: 15 is Purnima, 30 is Amavasya */
  n: number
  /** 1 to 15 within the paksha */
  count: number
  paksha: 'Shukla' | 'Krushna'
  full?: 'Purnima' | 'Amavasya'
  /** "Shukla 4", "Purnima" */
  text: string
  /** Marathi month, "Adhik " in front for a leap month */
  month: string
  /** True on the first day of the Marathi month */
  first: boolean
}
/** The tithi at Mumbai's sunrise on a YYYY-MM-DD date; null outside 2000 to 2100. */
export function tithiOn(date: string): Tithi | null
