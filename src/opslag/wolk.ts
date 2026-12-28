// De gedeelde opslag in Cloud Firestore. Alles staat onder families/{code}, zie firestore.rules.
import {
  collection, deleteField, doc, type DocumentReference, type Firestore, FieldPath, getDoc, getDocFromCache,
  limit, onSnapshot, orderBy, query, runTransaction, serverTimestamp, type Transaction,
} from 'firebase/firestore'
import {
  type Agenda, AgendaFout, BEWAAR_DAGEN, type Boeking, type NieuweBoeking, opgeruimd, verwijder, voegToe, wijzig, zetTerug,
} from '../kern/boekingen'
import { type Datum, verschil } from '../kern/datum'
import { SEIZOEN } from '../kern/gegevens'
import { begin } from './begin'
import { type Bericht, type Briefje, type Gegevens, type Inhoud, nieuwId, type Opslag, type Punt, TEKST_MAX } from './soorten'

type Kaal = Omit<Boeking, 'id'>
const LIJSTJES = ['aankomst', 'vertrek', 'wel', 'niet'] as const
/** Zo lang wachten we op antwoord voordat we zeggen dat er geen verbinding is. */
const GEDULD = 15_000

const naarAgenda = (d: { boekingen?: Record<string, Kaal> } | undefined): Agenda => ({
  boekingen: Object.entries(d?.boekingen ?? {}).map(([id, b]) => ({ id, ...b })),
})
// Elke regel van een lijstje is een tekst: het kenmerk, een spatie en de zin.
const naarPunt = (r: string): Punt => ({ id: r.slice(0, r.indexOf(' ')), tekst: r.slice(r.indexOf(' ') + 1) })
const kort = (t: string) => {
  const s = t.trim()
  if (!s || s.length > TEKST_MAX) throw new AgendaFout('ongeldig')
  return s
}
// Kijk naar de code en niet naar het soort fout: Firebase zit soms in twee bestanden, en dan herkent instanceof hem niet.
const foutcode = (e: unknown) => (e as { code?: string } | null)?.code
const isGeweigerd = (e: unknown) => foutcode(e) === 'permission-denied'

export function wolkOpslag(db: Firestore, code: string, stand: { vandaag: () => Datum; offline: () => boolean }): Opslag {
  const deel = (...pad: string[]) => doc(db, 'families', code, ...pad)
  const agendaDoc = deel('agenda', SEIZOEN.van.slice(0, 4))
  let toonFotos: (aantal: number) => void = () => {}

  /** Lezen, controleren en schrijven als een geheel. Schreef iemand ertussendoor, dan begint Firestore vanzelf opnieuw. */
  async function transactie<T>(doe: (t: Transaction) => Promise<T>): Promise<T> {
    if (stand.offline()) throw new AgendaFout('offline')
    let wekker: ReturnType<typeof setTimeout> | undefined
    // Is het geduld op, dan mag een late poging niets meer schrijven.
    let voorbij = false
    try {
      return await Promise.race([
        runTransaction(db, async (t) => {
          const uit = await doe(t)
          if (voorbij) throw new AgendaFout('offline')
          return uit
        }),
        new Promise<never>((_, nee) => {
          wekker = setTimeout(() => {
            voorbij = true
            nee(new AgendaFout('offline'))
          }, GEDULD)
        }),
      ])
    } catch (e) {
      if (foutcode(e) === 'unavailable' || foutcode(e) === 'deadline-exceeded') throw new AgendaFout('offline')
      throw e
    } finally {
      clearTimeout(wekker)
    }
  }

  /** Verandert een boeking, altijd gecontroleerd tegen de nieuwste agenda op de server. */
  const agenda = (id: string, doe: (a: Agenda, vandaag: Datum) => Agenda): Promise<Boeking> =>
    transactie(async (t) => {
      const oud = await t.get(agendaDoc)
      const boeking = doe(naarAgenda(oud.data()), stand.vandaag()).boekingen.find((b) => b.id === id)!
      const kaal = Object.fromEntries(Object.entries(boeking).filter(([k, w]) => k !== 'id' && w !== undefined))
      if (oud.exists()) t.update(agendaDoc, new FieldPath('boekingen', id), kaal, 'laatste', id)
      else t.set(agendaDoc, { boekingen: { [id]: kaal }, laatste: id })
      return boeking
    })
  const nieuwDoc = (ref: DocumentReference, inhoud: object) => transactie(async (t) => void t.set(ref, inhoud))

  return {
    volg(luister, mislukt) {
      const g: Partial<Gegevens> = {}
      let gestopt = false
      const zet = (nieuw: Partial<Gegevens>) => {
        Object.assign(g, nieuw)
        // Offline wacht Firestore lang voordat hij zegt dat iets leeg is. Laat de kalender daar niet op wachten.
        if (g.agenda && stand.offline()) Object.assign(g, { ...begin(), ...g })
        if (!gestopt && g.agenda && g.post && g.inhoud && g.gastenboek) luister({ ...(g as Gegevens) })
      }
      const fout = (e: unknown) => {
        if (!gestopt) mislukt?.(isGeweigerd(e) ? 'code' : 'storing')
      }
      const post = query(collection(db, 'families', code, 'post'), orderBy('op'))
      let stopFotos = () => {}
      toonFotos = (aantal) => {
        const vorige = stopFotos
        // Een meer dan nodig, zodat de app weet of er nog foto's zijn.
        const q = query(collection(db, 'families', code, 'gastenboek'), orderBy('op', 'desc'), limit(aantal + 1))
        stopFotos = onSnapshot(q, (s) => zet({
          gastenboek: s.docs.map((d) => {
            const { op: _, ...b } = d.data()
            return { id: d.id, ...b } as Bericht
          }),
        }), fout)
        vorige()
      }
      const stops = [
        // Ook als alleen de herkomst verandert: anders horen we het niet als de server een lege agenda bevestigt.
        onSnapshot(agendaDoc, { includeMetadataChanges: true }, (s) => {
          // Uit het geheugen van de telefoon en leeg: dan weten we het niet. Zeg dus niet dat alles vrij is.
          if (!s.exists() && s.metadata.fromCache) {
            if (stand.offline()) fout(null)
            return
          }
          zet({ agenda: opgeruimd(naarAgenda(s.data()), stand.vandaag()) })
        }, fout),
        onSnapshot(post, (s) => zet({
          post: s.docs
            .map((d) => {
              const { op: _, ...p } = d.data()
              return { id: d.id, ...p } as Briefje
            })
            .filter((p) => !p.afOp || verschil(p.afOp, stand.vandaag()) <= BEWAAR_DAGEN),
        }), fout),
        onSnapshot(deel('inhoud', 'caravan'), (s) => {
          const d = s.data() as Record<keyof Inhoud, string[]> | undefined
          zet({ inhoud: d ? (Object.fromEntries(LIJSTJES.map((l) => [l, d[l].map(naarPunt)])) as unknown as Inhoud) : begin().inhoud })
        }, fout),
      ]
      toonFotos(10)
      return () => {
        gestopt = true
        stops.forEach((s) => s())
        stopFotos()
      }
    },
    toonFotos: (aantal) => toonFotos(aantal),
    boek(n: NieuweBoeking) {
      const id = nieuwId()
      return agenda(id, (a, v) => voegToe(a, id, n, v))
    },
    wijzigBoeking: (id, n) => agenda(id, (a, v) => wijzig(a, id, n, v)),
    verwijderBoeking: async (id) => void (await agenda(id, (a, v) => verwijder(a, id, v))),
    zetBoekingTerug: async (b) => void (await agenda(b.id, (a, v) => zetTerug(a, b, v))),
    schrijfBriefje: async (n) =>
      nieuwDoc(deel('post', nieuwId()), {
        soort: n.soort, tekst: kort(n.tekst), naam: kort(n.naam), datum: stand.vandaag(), op: serverTimestamp(),
      }),
    vinkBriefje: (id, af) => transactie(async (t) => void t.update(deel('post', id), { afOp: af ? stand.vandaag() : deleteField() })),
    bewaarInhoud: (i) =>
      nieuwDoc(deel('inhoud', 'caravan'), Object.fromEntries(LIJSTJES.map((l) => [l, i[l].map((p) => `${p.id} ${p.tekst}`)]))),
    async plaatsFoto({ groot, ...n }) {
      const id = nieuwId()
      const bericht = { ...n, naam: kort(n.naam), zin: kort(n.zin), datum: stand.vandaag(), op: serverTimestamp() }
      await transactie(async (t) => void t.set(deel('fotos', id), { groot }).set(deel('gastenboek', id), bericht))
    },
    async groteFoto(id) {
      // Een foto verandert nooit: staat hij al op de telefoon, haal hem dan niet opnieuw op.
      const ref = deel('fotos', id)
      const d = await getDocFromCache(ref).catch(() => getDoc(ref))
      return (d.data()?.groot as string | undefined) ?? null
    },
  }
}
