import { getTimes } from 'suncalc'
import { type Datum, moment, tijdstip } from './datum'
import { PLEK } from './gegevens'

/** Zon op en onder, in minuten Nederlandse tijd. */
export function zon(d: Datum): { op: number; onder: number } {
  const t = getTimes(tijdstip(d, 720), PLEK.lat, PLEK.lon)
  const min = (x: Date | null) => (x ? moment(new Date(x.getTime() + 30e3)).min : 0)
  return { op: min(t.sunrise), onder: min(t.sunset) }
}

/** Hoe ver de zon op zijn boog is: 0 = op, 1 = onder, null = nacht. */
export function zonDeel(d: Datum, min: number): number | null {
  const { op, onder } = zon(d)
  return min < op || min > onder ? null : (min - op) / (onder - op)
}
