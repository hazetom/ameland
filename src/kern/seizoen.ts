import { EVENEMENTEN, OPENINGSTIJDEN, SEIZOEN, VAKANTIES } from './gegevens'
import { type Datum, dm, klok, maand, minuten, type Moment, plus } from './datum'

const REGIOS = ['noord', 'midden', 'zuid'] as const

/** Heeft een van de drie regio's die dag schoolvakantie? */
export const isVakantie = (d: Datum): boolean =>
  VAKANTIES.some((v) => REGIOS.some((r) => d >= v[r][0]! && d <= v[r][1]!))

/** De uitleg onder de kalender voor deze maand (JJJJ-MM). */
export function vakantieTekst(jaarMaand: string): string | null {
  const v = VAKANTIES.find((v) =>
    REGIOS.some((r) => v[r][0]!.slice(0, 7) <= jaarMaand && v[r][1]!.slice(0, 7) >= jaarMaand),
  )
  return v?.tekst ?? null
}

/** De eerste maand in de kalender. Een boeking voor het seizoen moet ook te zien zijn. */
export const eersteMaand = (bezet: { van: Datum }[]): string =>
  [SEIZOEN.van, ...bezet.map((b) => b.van)].sort()[0]!.slice(0, 7)

/** Een datum binnen het seizoen, zo dicht mogelijk bij d. */
export const binnenSeizoen = (d: Datum): Datum =>
  d < SEIZOEN.van ? SEIZOEN.van : d > SEIZOEN.tot ? SEIZOEN.tot : d

export interface OpenStand {
  naam: string
  open: boolean
  tekst: string
  /** Openingsblokken van vandaag, in minuten. */
  blokken: [number, number][]
}

/** Staan alle openingstijden voor dit seizoen al vast? */
export const OPENINGSTIJDEN_ZEKER = !OPENINGSTIJDEN.some((z) => z.status.includes('nog controleren'))

const blokkenOp = (zaak: (typeof OPENINGSTIJDEN)[number], d: Datum): [number, number][] =>
  (zaak.perioden.find((p) => d >= p.van && d <= p.tot)?.blokken ?? []).map((b) => [
    minuten(b[0]!),
    minuten(b[1]!),
  ])

export function openNu({ datum, min }: Moment): OpenStand[] {
  return OPENINGSTIJDEN.map((zaak) => {
    const blokken = blokkenOp(zaak, datum)
    const nu = blokken.find(([a, b]) => min >= a && min < b)
    const straks = blokken.find(([a]) => a > min)
    const morgen = blokkenOp(zaak, plus(datum, 1))[0]
    const opent = zaak.perioden.map((p) => p.van).filter((v) => v > datum).sort()[0]
    return {
      naam: zaak.naam,
      open: !!nu,
      tekst: nu
        ? `open tot ${klok(nu[1])}`
        : straks
          ? `open om ${klok(straks[0])}`
          : morgen
            ? `morgen om ${klok(morgen[0])}`
            : opent
              ? `vanaf ${dm(opent)}`
              : 'gesloten',
      blokken,
    }
  })
}

/** Wat er deze maand is, en anders het eerstvolgende evenement van het seizoen. */
export function evenementen(d: Datum) {
  if (d.slice(0, 4) > SEIZOEN.van.slice(0, 4)) return []
  const m = d < SEIZOEN.van ? 0 : maand(d)
  const eerst = EVENEMENTEN.map((e) => e.maand).filter((q) => q >= m).sort((a, b) => a - b)[0]
  return EVENEMENTEN.filter((e) => e.maand === eerst)
}
