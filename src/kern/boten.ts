import { type Datum, type Moment, minuten, plus, verschil, wd } from './datum'
import { BOTEN } from './gegevens'

export type Richting = 'naarAmeland' | 'naarHolwert'
export type Dienst = 'boot' | 'sneldienst'
export const VAARTIJD = BOTEN.vaartijdMinuten
export const VERTREKOVERZICHT = BOTEN.actueel

export const isBekend = (d: Datum): boolean => d >= BOTEN.geldigVan && d <= BOTEN.geldigTot
/** Dagen waarvan nog niet zeker is of de feestdagregeling geldt. */
export const isOnzeker = (d: Datum): boolean => BOTEN.feestdagenNogTeControleren.includes(d)

/** Alle afvaarten van een dag, in minuten. Regels per dagsoort en periode tellen op. */
export function afvaarten(d: Datum, richting: Richting, dienst: Dienst): number[] {
  if (!isBekend(d)) return []
  const soort = BOTEN.feestdagenAlsZondag.includes(d) ? 'feestdag' : wd(d)
  const regels: { dienst: string; dagen: string[]; van?: string; tot?: string; nietOp?: string[]; tijden: string[] }[] =
    BOTEN[richting]
  return regels
    .filter((r) => r.dienst === dienst && r.dagen.includes(soort))
    .filter((r) => (!r.van || d >= r.van) && (!r.tot || d <= r.tot) && !r.nietOp?.includes(d))
    .flatMap((r) => r.tijden.map(minuten))
    .sort((a, b) => a - b)
}

export interface VolgendeBoot {
  datum: Datum
  tijd: number
  /** Minuten tot vertrek. */
  over: number
  /** De vorige boot (kan van gisteren zijn). */
  vorige: number
  /** Van de vorige naar de volgende boot: 0 tot 1. */
  voortgang: number
  daarna: number[]
  sneldienst: number[]
  /** Vaart de sneldienst op deze dag? */
  sneldienstVaart: boolean
}

export function volgendeBoot({ datum, min }: Moment, richting: Richting): VolgendeBoot | null {
  if (!isBekend(datum) || !isBekend(plus(datum, 1))) return null
  // Alles in minuten vanaf middernacht vandaag, gisteren is negatief.
  const reeks = [-1, 0, 1].flatMap((i) =>
    afvaarten(plus(datum, i), richting, 'boot').map((t) => t + i * 1440),
  )
  const i = reeks.findIndex((t) => t >= min)
  const tijd = reeks[i]
  if (tijd === undefined) return null
  const vorige = reeks[i - 1] ?? tijd - 1440
  const dagNr = Math.floor(tijd / 1440)
  const d = plus(datum, dagNr)
  const snel = afvaarten(d, richting, 'sneldienst')
  return {
    datum: d,
    tijd: tijd - dagNr * 1440,
    over: tijd - min,
    vorige: ((vorige % 1440) + 1440) % 1440,
    voortgang: (min - vorige) / (tijd - vorige),
    daarna: reeks.slice(i + 1).filter((t) => t < (dagNr + 1) * 1440).slice(0, 3).map((t) => t - dagNr * 1440),
    sneldienst: snel.filter((t) => t + dagNr * 1440 >= min).slice(0, 3),
    sneldienstVaart: snel.length > 0,
  }
}

/** 'over 1 uur 35', 'over 20 minuten', 'morgen' */
export function overTekst(b: VolgendeBoot, vandaag: Datum): string {
  if (verschil(vandaag, b.datum) > 0) return 'morgen'
  if (b.over === 0) return 'vertrekt nu'
  if (b.over < 60) return `over ${b.over} ${b.over === 1 ? 'minuut' : 'minuten'}`
  const m = b.over % 60
  return `over ${Math.floor(b.over / 60)} uur${m ? ` ${m}` : ''}`
}

/** Waar de gewone boot nu is: 0 = Holwert, 1 = Ameland. */
export function plekVanBoot({ datum, min }: Moment): number {
  const reizen = [-1, 0].flatMap((i) =>
    (['naarAmeland', 'naarHolwert'] as const).flatMap((r) =>
      afvaarten(plus(datum, i), r, 'boot').map((t) => ({ t: t + i * 1440, r })),
    ),
  )
  const laatste = reizen.filter((q) => q.t <= min).sort((a, b) => b.t - a.t)[0]
  if (!laatste) return 1
  const deel = Math.min(1, (min - laatste.t) / VAARTIJD.boot)
  return laatste.r === 'naarAmeland' ? deel : 1 - deel
}
