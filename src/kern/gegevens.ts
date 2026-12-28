// De vaste gegevens van dit seizoen. Voor een nieuw jaar: zie README.
import boten from '../../data/boten-2027.json'
import seizoen from '../../data/seizoen-2027.json'
import getij from '../../data/getij-2027.json'
import type { Datum } from './datum'

export const JAAR = 2027
export const SEIZOEN: { van: Datum; tot: Datum } = seizoen.seizoen
export const VAKANTIES = seizoen.schoolvakanties.lijst
export const OPENINGSTIJDEN = seizoen.openingstijden as {
  naam: string
  status: string
  /** De eerste periode die bij een dag past, telt. Zonder dagen geldt hij elke dag. */
  perioden: { van: Datum; tot: Datum; dagen?: string[]; blokken: string[][] }[]
}[]
export const OPENINGSTIJDEN_NAGEKEKEN: Datum = seizoen.openingstijdenNagekeken
export const EVENEMENTEN = seizoen.evenementen
export const AGENDA_LINK = seizoen.agendaLink
export const BOTEN = boten
export const GETIJ = getij as unknown as {
  station: string
  dagen: Record<Datum, [string, 'eb' | 'vloed', number][]>
}

/** De caravan, voor zon en weer. */
export const PLEK = { lat: 53.457, lon: 5.773 }
