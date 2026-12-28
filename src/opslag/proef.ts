import {
  AgendaFout, BEWAAR_DAGEN, type Boeking, type NieuweBoeking, opgeruimd, verwijder, voegToe, wijzig, zetTerug,
} from '../kern/boekingen'
import { type Datum, verschil } from '../kern/datum'
import { type Briefje, type Gegevens, nieuwId, type Opslag, TEKST_MAX } from './soorten'

/** Plek waar de proefversie bewaart. Losgemaakt, zodat de tests er een van geheugen kunnen maken. */
export interface Kluis {
  lees(): Gegevens
  schrijf(g: Gegevens): void
  /** Voert dit uit terwijl niemand anders kan schrijven. */
  opSlot<T>(doe: () => Promise<T>): Promise<T>
  bijWijziging(luister: () => void): () => void
  bewaarFoto(id: string, foto: string): Promise<void>
  haalFoto(id: string): Promise<string | null>
}

export interface Proefstand {
  vandaag: () => Datum
  offline: () => boolean
  /** Doet alsof een ander net iets eerder dezelfde dagen boekte. */
  anderWasEerder?: () => boolean
}

export function proefOpslag(kluis: Kluis, stand: Proefstand): Opslag {
  const luisteraars = new Set<(g: Gegevens) => void>()
  const vertel = () => {
    const g = kluis.lees()
    luisteraars.forEach((l) => l(g))
  }

  /** Lezen, controleren en schrijven als een geheel, net als straks bij Firestore. */
  async function transactie<T>(doe: (g: Gegevens) => [Gegevens, T]): Promise<T> {
    if (stand.offline()) throw new AgendaFout('offline')
    const uit = await kluis.opSlot(async () => {
      const [nieuw, uit] = doe(kluis.lees())
      kluis.schrijf(nieuw)
      return uit
    })
    vertel()
    return uit
  }
  const agenda = (doe: (a: Gegevens['agenda'], vandaag: Datum) => Gegevens['agenda']) =>
    transactie<void>((g) => {
      const v = stand.vandaag()
      return [{ ...g, agenda: opgeruimd(doe(g.agenda, v), v) }, undefined]
    })
  const kort = (t: string) => {
    const s = t.trim()
    if (!s || s.length > TEKST_MAX) throw new AgendaFout('ongeldig')
    return s
  }

  return {
    volg(luister) {
      luisteraars.add(luister)
      luister(kluis.lees())
      const stop = kluis.bijWijziging(() => luister(kluis.lees()))
      return () => {
        luisteraars.delete(luister)
        stop()
      }
    },
    toonFotos() {},
    async boek(n: NieuweBoeking) {
      const id = nieuwId()
      if (stand.anderWasEerder?.())
        await agenda((a, v) => voegToe(a, nieuwId(), { ...n, naam: 'Iemand anders', soort: 'definitief' }, v))
      return transactie<Boeking>((g) => {
        const a = voegToe(g.agenda, id, n, stand.vandaag())
        return [{ ...g, agenda: a }, a.boekingen.find((b) => b.id === id)!]
      })
    },
    wijzigBoeking: (id, n) =>
      transactie<Boeking>((g) => {
        const a = wijzig(g.agenda, id, n, stand.vandaag())
        return [{ ...g, agenda: a }, a.boekingen.find((b) => b.id === id)!]
      }),
    verwijderBoeking: (id) => agenda((a, v) => verwijder(a, id, v)),
    zetBoekingTerug: (versie) => agenda((a, v) => zetTerug(a, versie, v)),
    schrijfBriefje: (n) =>
      transactie((g) => [
        {
          ...g,
          post: [...g.post, { id: nieuwId(), soort: n.soort, tekst: kort(n.tekst), naam: kort(n.naam), datum: stand.vandaag() }],
        },
        undefined,
      ]),
    vinkBriefje: (id, af) =>
      transactie((g) => {
        const v = stand.vandaag()
        return [
          {
            ...g,
            post: g.post
              .map((p) => {
                if (p.id !== id) return p
                const { afOp: _, ...open } = p
                return af ? { ...open, afOp: v } : open
              })
              .filter((p: Briefje) => !p.afOp || verschil(p.afOp, v) <= BEWAAR_DAGEN),
          },
          undefined,
        ]
      }),
    bewaarInhoud: (inhoud) => transactie((g) => [{ ...g, inhoud }, undefined]),
    async plaatsFoto({ groot, ...n }) {
      if (stand.offline()) throw new AgendaFout('offline')
      const id = nieuwId()
      const bericht = { ...n, id, naam: kort(n.naam), zin: kort(n.zin), datum: stand.vandaag() }
      await kluis.bewaarFoto(id, groot)
      await transactie((g) => [{ ...g, gastenboek: [bericht, ...g.gastenboek] }, undefined])
    },
    groteFoto: (id) => kluis.haalFoto(id),
  }
}
