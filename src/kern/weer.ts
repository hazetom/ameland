import { doos } from '../opslag/doos'
import type { Datum } from './datum'
import { PLEK } from './gegevens'

export type WeerSoort = 'zon' | 'half' | 'wolk' | 'regen'
export interface WeerDag {
  datum: Datum
  hoog: number
  laag: number
  soort: WeerSoort
}
export interface Weer {
  /** Tijdstip in milliseconden. */
  opgehaald: number
  nu: { temp: number; tekst: string; wind: number; soort: WeerSoort }
  dagen: WeerDag[]
}

/** Vertaalt de weercode (WMO) van Open-Meteo naar een plaatje en een woord. */
export function weerCode(code: number): { soort: WeerSoort; tekst: string } {
  if (code === 0) return { soort: 'zon', tekst: 'Onbewolkt' }
  if (code === 1) return { soort: 'zon', tekst: 'Bijna onbewolkt' }
  if (code === 2) return { soort: 'half', tekst: 'Half bewolkt' }
  if (code === 3) return { soort: 'wolk', tekst: 'Bewolkt' }
  if (code <= 48) return { soort: 'wolk', tekst: 'Mist' }
  if (code <= 57) return { soort: 'regen', tekst: 'Motregen' }
  if (code <= 67) return { soort: 'regen', tekst: 'Regen' }
  if (code <= 77) return { soort: 'regen', tekst: 'Sneeuw' }
  if (code <= 82) return { soort: 'regen', tekst: 'Buien' }
  if (code <= 86) return { soort: 'regen', tekst: 'Sneeuwbuien' }
  return { soort: 'regen', tekst: 'Onweer' }
}

/** Windkracht uit meters per seconde. */
export const windkracht = (ms: number): number =>
  [0.3, 1.6, 3.4, 5.5, 8, 10.8, 13.9, 17.2, 20.8, 24.5, 28.5, 32.7].filter((g) => ms >= g).length

export const ADRES =
  'https://api.open-meteo.com/v1/forecast?' +
  new URLSearchParams({
    latitude: String(PLEK.lat),
    longitude: String(PLEK.lon),
    timezone: 'Europe/Amsterdam',
    forecast_days: '16',
    wind_speed_unit: 'ms',
    current: 'temperature_2m,weather_code,wind_speed_10m',
    daily: 'weather_code,temperature_2m_max,temperature_2m_min',
  })

export interface Antwoord {
  current: { temperature_2m: number; weather_code: number; wind_speed_10m: number }
  daily: {
    time: string[]
    weather_code: (number | null)[]
    temperature_2m_max: (number | null)[]
    temperature_2m_min: (number | null)[]
  }
}

export function leesWeer(a: Antwoord, opgehaald: number): Weer {
  const c = weerCode(a.current.weather_code)
  return {
    opgehaald,
    nu: { ...c, temp: Math.round(a.current.temperature_2m), wind: windkracht(a.current.wind_speed_10m) },
    dagen: a.daily.time.flatMap((datum, i) => {
      const code = a.daily.weather_code[i], hoog = a.daily.temperature_2m_max[i], laag = a.daily.temperature_2m_min[i]
      if (code == null || hoog == null || laag == null) return []
      return [{ datum, hoog: Math.round(hoog), laag: Math.round(laag), soort: weerCode(code).soort }]
    }),
  }
}

export const UUR = 3600e3
const SLEUTEL = 'ameland.weer'

export const bewaardWeer = (): Weer | null => {
  try {
    const t = doos.lees(SLEUTEL)
    // Het losse bestand mag niets ophalen en krijgt de stand van het bouwen mee.
    return t ? (JSON.parse(t) as Weer) : __WEER__ && leesWeer(__WEER__, __WEER_VAN__)
  } catch {
    return null
  }
}

/** Haalt het weer op, hooguit een keer per uur. */
export async function haalWeer(opnieuw = false): Promise<Weer> {
  const oud = bewaardWeer()
  if (!opnieuw && oud && !__WEER__ && Date.now() - oud.opgehaald < UUR) return oud
  const r = await fetch(ADRES, { signal: AbortSignal.timeout(12_000) })
  if (!r.ok) throw new Error(`weer ${r.status}`)
  const weer = leesWeer((await r.json()) as Antwoord, Date.now())
  doos.schrijf(SLEUTEL, JSON.stringify(weer))
  return weer
}
