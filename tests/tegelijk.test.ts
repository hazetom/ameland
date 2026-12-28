import { describe, expect, it } from 'vitest'
import { actieve, AgendaFout } from '../src/kern/boekingen'
import { type Kluis, proefOpslag } from '../src/opslag/proef'
import type { Gegevens } from '../src/opslag/soorten'

const VANDAAG = '2027-07-01'

/** Een gedeelde kluis met een echt slot en wat vertraging, zoals via internet. */
function gedeeld() {
  let data: Gegevens = {
    agenda: { boekingen: [] }, post: [], gastenboek: [],
    inhoud: { aankomst: [], vertrek: [], wel: [], niet: [] },
  }
  let rij: Promise<unknown> = Promise.resolve()
  const luisteraars = new Set<() => void>()
  const kluis: Kluis = {
    lees: () => structuredClone(data),
    schrijf: (g) => {
      data = g
      luisteraars.forEach((l) => l())
    },
    opSlot(doe) {
      const uit = rij.then(async () => {
        await new Promise((k) => setTimeout(k, 2))
        return doe()
      })
      rij = uit.catch(() => {})
      return uit
    },
    bijWijziging: (l) => {
      luisteraars.add(l)
      return () => luisteraars.delete(l)
    },
    bewaarFoto: async () => {},
    haalFoto: async () => null,
  }
  return { kluis, bezet: () => actieve(data.agenda, VANDAAG) }
}
const telefoon = (kluis: Kluis, offline = false) =>
  proefOpslag(kluis, { vandaag: () => VANDAAG, offline: () => offline })
const boeking = (naam: string, van = '2027-07-09', tot = '2027-07-13') =>
  ({ naam, van, tot, soort: 'definitief' }) as const

describe('twee mensen die tegelijk boeken', () => {
  it('geeft de dagen aan precies een van de twee', async () => {
    const { kluis, bezet } = gedeeld()
    const uit = await Promise.allSettled([
      telefoon(kluis).boek(boeking('Gast A')),
      telefoon(kluis).boek(boeking('Gast B', '2027-07-12', '2027-07-15')),
    ])
    expect(uit.map((u) => u.status)).toEqual(['fulfilled', 'rejected'])
    expect(((uit[1] as PromiseRejectedResult).reason as AgendaFout).soort).toBe('bezet')
    expect(bezet().map((b) => b.naam)).toEqual(['Gast A'])
  })
  it('laat twee mensen op dezelfde wisseldag allebei toe', async () => {
    const { kluis, bezet } = gedeeld()
    await Promise.all([
      telefoon(kluis).boek(boeking('Gast A')),
      telefoon(kluis).boek(boeking('Gast B', '2027-07-13', '2027-07-15')),
    ])
    expect(bezet()).toHaveLength(2)
  })
  it('houdt ook met twintig telefoons tegelijk geen dubbele nachten over', async () => {
    const { kluis, bezet } = gedeeld()
    await Promise.allSettled(
      Array.from({ length: 20 }, (_, i) =>
        telefoon(kluis).boek(boeking(`Gast ${i}`, `2027-07-${10 + (i % 7)}`, `2027-07-${12 + (i % 7)}`)),
      ),
    )
    const b = bezet()
    expect(b.length).toBeGreaterThan(1)
    b.slice(1).forEach((q, i) => expect(q.van >= b[i]!.tot).toBe(true))
  })
  it('laat een ander de boeking meteen zien', async () => {
    const { kluis } = gedeeld()
    let gezien = 0
    telefoon(kluis).volg((g) => (gezien = g.agenda.boekingen.length))
    await telefoon(kluis).boek(boeking('Gast A'))
    expect(gezien).toBe(1)
  })
  it('boekt niets als je offline bent', async () => {
    const { kluis, bezet } = gedeeld()
    await expect(telefoon(kluis, true).boek(boeking('Gast A'))).rejects.toMatchObject({ soort: 'offline' })
    expect(bezet()).toEqual([])
  })
})

describe('flessenpost', () => {
  it('kan worden afgevinkt en teruggehaald', async () => {
    const { kluis } = gedeeld()
    const t = telefoon(kluis)
    await t.schrijfBriefje({ soort: 'letop', tekst: ' Kachel ', naam: 'Gast B' })
    const id = kluis.lees().post[0]!.id
    await t.vinkBriefje(id, true)
    expect(kluis.lees().post[0]).toMatchObject({ tekst: 'Kachel', afOp: VANDAAG })
    await t.vinkBriefje(id, false)
    expect(kluis.lees().post[0]!.afOp).toBeUndefined()
  })
})
