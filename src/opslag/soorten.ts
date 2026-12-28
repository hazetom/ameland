import type { Agenda, Boeking, NieuweBoeking } from '../kern/boekingen'
import type { Datum } from '../kern/datum'

export type BriefjeSoort = 'meenemen' | 'repareren' | 'letop'
export interface Briefje {
  id: string
  soort: BriefjeSoort
  tekst: string
  naam: string
  datum: Datum
  /** De dag waarop het is afgevinkt. */
  afOp?: Datum
}

export interface Punt {
  id: string
  tekst: string
}
/** De vaste lijstjes van de caravan. */
export interface Inhoud {
  aankomst: Punt[]
  vertrek: Punt[]
  wel: Punt[]
  niet: Punt[]
}
/** Staat altijd vast bij Niet. */
export const HONDEN = 'Honden meenemen, dat mag niet op de camping'

export interface Bericht {
  id: string
  naam: string
  zin: string
  datum: Datum
  /** Kleine voorvertoning. De grote foto staat apart. */
  klein: string
  b: number
  h: number
}
export type NieuwBericht = Pick<Bericht, 'naam' | 'zin' | 'klein' | 'b' | 'h'> & { groot: string }

export interface Gegevens {
  agenda: Agenda
  post: Briefje[]
  inhoud: Inhoud
  /** Nieuwste eerst. */
  gastenboek: Bericht[]
}

/**
 * Waar de gedeelde gegevens staan. In de proefversie is dat de browser zelf,
 * in de echte app wordt dat Firestore.
 */
export interface Opslag {
  volg(luister: (g: Gegevens) => void): () => void
  boek(n: NieuweBoeking): Promise<Boeking>
  wijzigBoeking(id: string, n: NieuweBoeking): Promise<Boeking>
  verwijderBoeking(id: string): Promise<void>
  zetBoekingTerug(versie: Boeking): Promise<void>
  schrijfBriefje(n: Pick<Briefje, 'soort' | 'tekst' | 'naam'>): Promise<void>
  vinkBriefje(id: string, af: boolean): Promise<void>
  bewaarInhoud(i: Inhoud): Promise<void>
  plaatsFoto(n: NieuwBericht): Promise<void>
  groteFoto(id: string): Promise<string | null>
}

export const TEKST_MAX = 140

export function nieuwId(): string {
  const b = crypto.getRandomValues(new Uint8Array(12))
  return Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('')
}
