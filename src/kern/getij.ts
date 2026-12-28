import { type Datum, klok, minuten, plus } from './datum'
import { GETIJ } from './gegevens'

export const STATION = GETIJ.station
export interface Stand {
  /** Minuten vanaf middernacht van de gevraagde dag. */
  min: number
  soort: 'eb' | 'vloed'
  hoogte: number
}

/** Hoog- en laagwater van een hele dag, op volgorde. */
export const getijOp = (d: Datum): Stand[] =>
  (GETIJ.dagen[d] ?? []).map(([t, soort, hoogte]) => ({ min: minuten(t), soort, hoogte }))

const rondom = (d: Datum): Stand[] =>
  [-1, 0, 1].flatMap((i) => getijOp(plus(d, i)).map((s) => ({ ...s, min: s.min + i * 1440 })))

/** Waterhoogte op een moment: een vloeiende golf tussen de bekende standen. */
export function hoogteOp(d: Datum, min: number): number | null {
  const r = rondom(d)
  const i = r.findIndex((s) => s.min >= min)
  const b = r[i], a = r[i - 1] ?? b
  if (!a || !b) return null
  if (a === b) return a.hoogte
  const f = (min - a.min) / (b.min - a.min)
  return (a.hoogte + b.hoogte) / 2 + ((a.hoogte - b.hoogte) / 2) * Math.cos(Math.PI * f)
}

export interface Golf {
  lijn: string
  vlak: string
  x: (min: number) => number
  y: (min: number) => number
}

/** De golf van een dag als svg-pad. Hoogste stand op yHoog, laagste op yLaag. */
export function golf(d: Datum, breed: number, hoog: number, yHoog: number, yLaag: number): Golf | null {
  const r = rondom(d).filter((s) => s.min > -400 && s.min < 1840)
  if (getijOp(d).length === 0) return null
  const max = Math.max(...r.map((s) => s.hoogte)), min = Math.min(...r.map((s) => s.hoogte))
  const x = (m: number) => (m / 1440) * breed
  const y = (m: number) => yLaag + ((hoogteOp(d, m)! - min) / (max - min)) * (yHoog - yLaag)
  const lijn = Array.from({ length: 97 }, (_, i) => i * 15)
    .map((m, i) => `${i ? 'L' : 'M'}${x(m).toFixed(1)} ${y(m).toFixed(1)}`)
    .join(' ')
  return { lijn, vlak: `${lijn} L${breed} ${hoog} L0 ${hoog}Z`, x, y }
}

export const tijdenVan = (d: Datum, soort: Stand['soort']): string =>
  getijOp(d).filter((s) => s.soort === soort).map((s) => klok(s.min)).join(' en ')

/** De eerstvolgende eb of vloed. Een tijd van morgen heeft min >= 1440. */
export const volgende = (d: Datum, min: number, soort: Stand['soort']): Stand | undefined =>
  rondom(d).find((s) => s.soort === soort && s.min >= min)
