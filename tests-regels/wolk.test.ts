import type { RulesTestEnvironment } from '@firebase/rules-unit-testing'
import { deleteApp, type FirebaseApp, initializeApp } from 'firebase/app'
import { connectFirestoreEmulator, getFirestore, terminate } from 'firebase/firestore'
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { actieve, type Boeking } from '../src/kern/boekingen'
import type { Gegevens, Opslag } from '../src/opslag/soorten'
import { wolkOpslag } from '../src/opslag/wolk'
import { CODE, omgeving, PROJECT, schoon } from './hulp'

const VANDAAG = '2027-07-01'
let t: RulesTestEnvironment
let apps: FirebaseApp[] = []
beforeAll(async () => void (t = await omgeving()))
beforeEach(() => schoon(t))
afterEach(async () => {
  await Promise.all(apps.map(async (a) => (await terminate(getFirestore(a)), deleteApp(a))))
  apps = []
})
afterAll(() => t.cleanup())

/** Elke telefoon heeft een eigen verbinding, net als in het echt. */
function telefoon(code = CODE, offline = false) {
  const app = initializeApp({ projectId: PROJECT, apiKey: 'test' }, `t${Math.random()}`)
  apps.push(app)
  const db = getFirestore(app)
  connectFirestoreEmulator(db, '127.0.0.1', 8085)
  const opslag = wolkOpslag(db, code, { vandaag: () => VANDAAG, offline: () => offline })
  const gezien: { g?: Gegevens; fout?: string } = {}
  return { opslag, gezien, volg: () => opslag.volg((g) => (gezien.g = g), (f) => (gezien.fout = f)) }
}
const boeking = (naam: string, van = '2027-07-09', tot = '2027-07-13') => ({ naam, van, tot, soort: 'definitief' }) as const
const tot = (f: () => void) => vi.waitFor(f, { timeout: 8000, interval: 30 })
const boek = (o: Opslag, naam: string, van?: string, t?: string) => o.boek(boeking(naam, van, t))

describe('de gedeelde agenda', () => {
  it('laat een ander een boeking meteen zien, ook na aanpassen, verwijderen en terugzetten', async () => {
    const a = telefoon(), b = telefoon()
    b.volg()
    await tot(() => expect(b.gezien.g?.agenda.boekingen).toEqual([]))
    const q = await boek(a.opslag, 'Gast A')
    const ziet = (w: Partial<Boeking>[]) => tot(() => expect(actieve(b.gezien.g!.agenda, VANDAAG)).toMatchObject(w))
    await ziet([{ id: q.id, naam: 'Gast A' }])
    await a.opslag.wijzigBoeking(q.id, { ...q, tot: '2027-07-14' })
    await ziet([{ tot: '2027-07-14' }])
    await b.opslag.verwijderBoeking(q.id)
    await ziet([])
    await b.opslag.zetBoekingTerug(q)
    await ziet([{ tot: '2027-07-13' }])
  })
  it('geeft dezelfde dagen aan precies een van twee mensen', async () => {
    const uit = await Promise.allSettled([boek(telefoon().opslag, 'Gast A'), boek(telefoon().opslag, 'Gast B', '2027-07-12', '2027-07-15')])
    expect(uit.map((u) => u.status).sort()).toEqual(['fulfilled', 'rejected'])
    expect(uit.find((u) => u.status === 'rejected')).toMatchObject({ reason: { soort: 'bezet' } })
  })
  it('houdt met acht telefoons tegelijk geen dubbele nachten over', async () => {
    await Promise.allSettled(Array.from({ length: 8 }, (_, i) => boek(telefoon().opslag, `Gast ${i}`, `2027-07-${10 + (i % 4)}`, `2027-07-${12 + (i % 4)}`)))
    const k = telefoon()
    k.volg()
    await tot(() => expect(k.gezien.g!.agenda.boekingen.length).toBeGreaterThan(0))
    const b = actieve(k.gezien.g!.agenda, VANDAAG)
    b.slice(1).forEach((q, i) => expect(q.van >= b[i]!.tot).toBe(true))
  })
  it('bewaart een optie en een boeking die vast is gemaakt', async () => {
    const a = telefoon()
    const o = await a.opslag.boek({ ...boeking('Gast A'), soort: 'optie' })
    expect(o.optieSinds).toBe(VANDAAG)
    expect(await a.opslag.wijzigBoeking(o.id, { ...o, soort: 'definitief' })).not.toHaveProperty('optieSinds')
  })
  it('boekt niets als je offline bent', async () => {
    await expect(boek(telefoon(CODE, true).opslag, 'Gast A')).rejects.toMatchObject({ soort: 'offline' })
  })
  it('zegt het als de familiecode niet klopt', async () => {
    const a = telefoon('y'.repeat(32))
    a.volg()
    await tot(() => expect(a.gezien.fout).toBe('code'))
    expect(a.gezien.g).toBeUndefined()
  })
})

describe('de rest', () => {
  it('flessenpost, lijstjes en gastenboek komen bij de ander aan', async () => {
    const a = telefoon(), b = telefoon()
    b.volg()
    await tot(() => expect(b.gezien.g?.inhoud.aankomst.length).toBeGreaterThan(0))
    await a.opslag.schrijfBriefje({ soort: 'letop', tekst: ' Kachel ', naam: 'Gast B' })
    await tot(() => expect(b.gezien.g!.post).toMatchObject([{ tekst: 'Kachel', datum: VANDAAG }]))
    const id = b.gezien.g!.post[0]!.id
    await b.opslag.vinkBriefje(id, true)
    await tot(() => expect(b.gezien.g!.post[0]!.afOp).toBe(VANDAAG))
    await b.opslag.vinkBriefje(id, false)
    await tot(() => expect(b.gezien.g!.post[0]).not.toHaveProperty('afOp'))

    const inhoud = { aankomst: [{ id: 'a1', tekst: 'Water aan, eerst' }], vertrek: [], wel: [], niet: [{ id: 'n1', tekst: 'Dit niet' }] }
    await a.opslag.bewaarInhoud(inhoud)
    await tot(() => expect(b.gezien.g!.inhoud).toEqual(inhoud))

    const jpg = 'data:image/jpeg;base64,'
    for (let i = 0; i < 12; i++) await a.opslag.plaatsFoto({ naam: 'Gast', zin: `Foto ${i}`, klein: jpg + 'AA', groot: `${jpg}groot${i}`, b: 4, h: 3 })
    await tot(() => expect(b.gezien.g!.gastenboek.map((f) => f.zin)).toEqual(Array.from({ length: 11 }, (_, i) => `Foto ${11 - i}`)))
    b.opslag.toonFotos(20)
    await tot(() => expect(b.gezien.g!.gastenboek).toHaveLength(12))
    expect(await b.opslag.groteFoto(b.gezien.g!.gastenboek[0]!.id)).toBe(`${jpg}groot11`)
  })
})
