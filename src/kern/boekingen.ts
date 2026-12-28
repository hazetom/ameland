import { type Datum, grootste, kleinste, plus, verschil } from './datum'
import { SEIZOEN } from './gegevens'

export interface Boeking {
  id: string
  /** Aankomstdag. */
  van: Datum
  /** Vertrekdag. Een ander kan op deze dag weer aankomen. */
  tot: Datum
  naam: string
  soort: 'definitief' | 'optie'
  /** Alleen bij een optie: de dag waarop hij erin is gezet. */
  optieSinds?: Datum
  /** Alleen bij een verwijderde boeking: de dag waarop dat gebeurde. */
  verwijderdOp?: Datum
}

export type NieuweBoeking = Pick<Boeking, 'van' | 'tot' | 'naam' | 'soort'>
export interface Agenda {
  boekingen: Boeking[]
}

export type AgendaFoutSoort = 'bezet' | 'weg' | 'offline' | 'ongeldig'
export class AgendaFout extends Error {
  constructor(public soort: AgendaFoutSoort) {
    super(soort)
  }
}

export const OPTIE_DAGEN = 14
export const BEWAAR_DAGEN = 30
export const NAAM_MAX = 40

/** De laatste dag waarop een optie geldt: na 14 dagen, of de dag voor aankomst. */
export const optieTot = (van: Datum, sinds: Datum): Datum =>
  kleinste(plus(sinds, OPTIE_DAGEN), plus(van, -1))
export const vervaltOp = (b: Boeking): Datum | null =>
  b.soort === 'optie' ? optieTot(b.van, b.optieSinds ?? b.van) : null
/** Op de dag van aankomst zelf kan een optie niet meer. */
export const optieKan = (van: Datum, vandaag: Datum): boolean => van > vandaag

/** Telt deze boeking mee? Een verlopen optie is meteen weer vrij. */
export function isActief(b: Boeking, vandaag: Datum): boolean {
  if (b.verwijderdOp) return false
  const einde = vervaltOp(b)
  return !einde || vandaag <= einde
}

export const actieve = (a: Agenda, vandaag: Datum): Boeking[] =>
  a.boekingen.filter((b) => isActief(b, vandaag)).sort((p, q) => (p.van < q.van ? -1 : 1))

/** Op een wisseldag vertrekt de een en komt de ander, dat is geen overlap. */
export const overlapt = (a: { van: Datum; tot: Datum }, b: { van: Datum; tot: Datum }): boolean =>
  a.van < b.tot && a.tot > b.van

/** Past deze periode in het seizoen en tussen de andere boekingen (die al actief zijn)? */
export const isVrij = (bezet: Boeking[], van: Datum, tot: Datum, vandaag: Datum, vanaf: Datum = SEIZOEN.van): boolean =>
  van >= grootste(vandaag, vanaf) &&
  tot <= SEIZOEN.tot &&
  tot > van &&
  !bezet.some((b) => overlapt(b, { van, tot }))

/**
 * De vertrekdag na het kiezen van een andere aankomstdag. Past de oude nog, dan blijft die staan.
 * Anders blijft het aantal nachten gelijk, of zoveel als er vrij zijn.
 */
export function vertrekNa(bezet: Boeking[], van: Datum, oud: { van: Datum; tot: Datum }, vandaag: Datum, vanaf: Datum = SEIZOEN.van): Datum {
  if (isVrij(bezet, van, oud.tot, vandaag, vanaf)) return oud.tot
  let n = verschil(oud.van, oud.tot)
  while (n > 1 && !isVrij(bezet, van, plus(van, n), vandaag, vanaf)) n--
  return plus(van, n)
}

/** De boeking die de nacht van deze dag bezet houdt. */
export const opNacht = (bezet: Boeking[], d: Datum): Boeking | undefined =>
  bezet.find((b) => d >= b.van && d < b.tot)

export type Regel =
  | { soort: 'vrij'; van: Datum; tot: Datum; nachten: number }
  | { soort: 'boeking'; boeking: Boeking }

/** Boekingen en vrije periodes door elkaar, vanaf vandaag. */
export function regels(bezet: Boeking[], vandaag: Datum): Regel[] {
  const uit: Regel[] = []
  let p = grootste(vandaag, SEIZOEN.van)
  const vrijTot = (tot: Datum) => {
    if (tot > p) uit.push({ soort: 'vrij', van: p, tot, nachten: verschil(p, tot) })
  }
  for (const b of bezet) {
    if (b.tot <= vandaag) continue
    vrijTot(b.van)
    uit.push({ soort: 'boeking', boeking: b })
    p = grootste(p, b.tot)
  }
  vrijTot(SEIZOEN.tot)
  return uit
}

// ---------------------------------------------------------------------------
// Wijzigingen. Elke functie krijgt de nieuwste agenda en geeft een nieuwe terug,
// of gooit een AgendaFout. De opslag draait ze altijd binnen een transactie,
// zodat twee mensen nooit dezelfde dagen kunnen boeken.

function controleer(a: Agenda, b: Boeking, vandaag: Datum, vorigeVan?: Datum) {
  const naam = b.naam.trim()
  if (!naam || naam.length > NAAM_MAX || b.tot <= b.van) throw new AgendaFout('ongeldig')
  // Een boeking die al voor het seizoen begint, mag je nog wel aanpassen.
  if (b.van < kleinste(SEIZOEN.van, vorigeVan ?? SEIZOEN.van) || b.tot > SEIZOEN.tot) throw new AgendaFout('ongeldig')
  // Wie er al is, mag zijn vertrekdag nog aanpassen. Verder begint niets in het verleden.
  if (b.van < vandaag && b.van !== vorigeVan) throw new AgendaFout('ongeldig')
  if (b.soort === 'optie' && !optieKan(b.van, vandaag)) throw new AgendaFout('ongeldig')
  if (actieve(a, vandaag).some((q) => q.id !== b.id && overlapt(q, b))) throw new AgendaFout('bezet')
}

const vervang = (a: Agenda, b: Boeking): Agenda => ({
  boekingen: a.boekingen.map((q) => (q.id === b.id ? b : q)),
})
const zoek = (a: Agenda, id: string): Boeking => {
  const b = a.boekingen.find((q) => q.id === id)
  if (!b) throw new AgendaFout('weg')
  return b
}

const zonderVelden = (n: NieuweBoeking & { id: string }): Boeking => ({
  id: n.id, van: n.van, tot: n.tot, naam: n.naam.trim(), soort: n.soort,
})

export function voegToe(a: Agenda, id: string, n: NieuweBoeking, vandaag: Datum): Agenda {
  const b = zonderVelden({ ...n, id })
  if (b.soort === 'optie') b.optieSinds = vandaag
  controleer(a, b, vandaag)
  return { boekingen: [...a.boekingen, b] }
}

export function wijzig(a: Agenda, id: string, n: NieuweBoeking, vandaag: Datum): Agenda {
  const oud = zoek(a, id)
  if (!isActief(oud, vandaag)) throw new AgendaFout('weg')
  const b = zonderVelden({ ...n, id })
  if (b.soort === 'optie') b.optieSinds = oud.optieSinds ?? vandaag
  controleer(a, b, vandaag, oud.van)
  return vervang(a, b)
}

export function verwijder(a: Agenda, id: string, vandaag: Datum): Agenda {
  return vervang(a, { ...zoek(a, id), verwijderdOp: vandaag })
}

/** Ongedaan maken: zet precies deze versie terug, als de dagen nog vrij zijn. */
export function zetTerug(a: Agenda, versie: Boeking, vandaag: Datum): Agenda {
  zoek(a, versie.id)
  const { verwijderdOp: _, ...b } = versie
  if (!isActief(b, vandaag)) throw new AgendaFout('weg')
  if (actieve(a, vandaag).some((q) => q.id !== b.id && overlapt(q, b))) throw new AgendaFout('bezet')
  return vervang(a, b)
}

/** Verwijderde boekingen die nog terug te halen zijn. */
export const prullenbak = (a: Agenda, vandaag: Datum): Boeking[] =>
  a.boekingen.filter(
    (b) =>
      b.verwijderdOp &&
      verschil(b.verwijderdOp, vandaag) <= BEWAAR_DAGEN &&
      b.van >= vandaag &&
      isActief({ ...b, verwijderdOp: undefined }, vandaag),
  )

/** Laat verwijderde boekingen van meer dan 30 dagen geleden echt vallen. */
export const opgeruimd = (a: Agenda, vandaag: Datum): Agenda => ({
  boekingen: a.boekingen.filter(
    (b) => !b.verwijderdOp || verschil(b.verwijderdOp, vandaag) <= BEWAAR_DAGEN,
  ),
})
