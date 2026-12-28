import { describe, expect, it } from 'vitest'
import {
  type Agenda, AgendaFout, type NieuweBoeking, actieve, isVrij, opgeruimd, optieTot, overlapt,
  prullenbak, regels, vertrekNa, verwijder, vervaltOp, voegToe, wijzig, zetTerug,
} from '../src/kern/boekingen'

const VANDAAG = '2027-07-01'
const leeg: Agenda = { boekingen: [] }
const nieuw = (van: string, tot: string, extra: Partial<NieuweBoeking> = {}): NieuweBoeking => ({
  van, tot, naam: 'Gast A', soort: 'definitief', ...extra,
})
const met = (...b: NieuweBoeking[]) => b.reduce((a, n, i) => voegToe(a, `b${i}`, n, VANDAAG), leeg)
const fout = (f: () => unknown) => {
  try {
    f()
  } catch (e) {
    return e instanceof AgendaFout ? e.soort : e
  }
  return 'geen fout'
}

describe('overlap en wisseldag', () => {
  const bezet = { van: '2027-07-10', tot: '2027-07-15' }
  it.each([
    ['ervoor', '2027-07-05', '2027-07-09', false],
    ['tot de aankomstdag (wisseldag)', '2027-07-05', '2027-07-10', false],
    ['een nacht te lang', '2027-07-05', '2027-07-11', true],
    ['erbinnen', '2027-07-11', '2027-07-12', true],
    ['eromheen', '2027-07-01', '2027-07-31', true],
    ['precies gelijk', '2027-07-10', '2027-07-15', true],
    ['vanaf de laatste nacht', '2027-07-14', '2027-07-16', true],
    ['vanaf de vertrekdag (wisseldag)', '2027-07-15', '2027-07-16', false],
  ])('%s', (_, van, tot, verwacht) => {
    expect(overlapt(bezet, { van, tot })).toBe(verwacht)
    expect(fout(() => voegToe(met(nieuw(bezet.van, bezet.tot)), 'x', nieuw(van, tot), VANDAAG)))
      .toBe(verwacht ? 'bezet' : 'geen fout')
  })

  it('telt een verwijderde boeking niet mee', () => {
    const a = verwijder(met(nieuw('2027-07-10', '2027-07-15')), 'b0', VANDAAG)
    expect(fout(() => voegToe(a, 'x', nieuw('2027-07-10', '2027-07-15'), VANDAAG))).toBe('geen fout')
  })
})

describe('periode over twee maanden', () => {
  it('houdt dagen in beide maanden bezet', () => {
    const a = met(nieuw('2027-07-29', '2027-08-03'))
    expect(isVrij(a.boekingen, '2027-07-31', '2027-08-01', VANDAAG)).toBe(false)
    expect(isVrij(a.boekingen, '2027-08-02', '2027-08-05', VANDAAG)).toBe(false)
    expect(isVrij(a.boekingen, '2027-08-03', '2027-08-05', VANDAAG)).toBe(true)
  })
  it('telt de vrije nachten over de maandgrens', () => {
    const a = met(nieuw('2027-07-24', '2027-07-31'), nieuw('2027-08-07', '2027-08-14'))
    expect(regels(a.boekingen, VANDAAG)[2]).toMatchObject({
      soort: 'vrij', van: '2027-07-31', tot: '2027-08-07', nachten: 7,
    })
  })
})

describe('optie die vervalt', () => {
  it('geldt 14 dagen', () => expect(optieTot('2027-08-20', '2027-07-01')).toBe('2027-07-15'))
  it('of tot de dag voor aankomst als dat eerder is', () =>
    expect(optieTot('2027-07-09', '2027-07-01')).toBe('2027-07-08'))

  const a = met(nieuw('2027-08-20', '2027-08-22', { soort: 'optie' }))
  it('is op de laatste dag nog bezet', () => {
    expect(actieve(a, '2027-07-15')).toHaveLength(1)
    expect(fout(() => voegToe(a, 'x', nieuw('2027-08-20', '2027-08-22'), '2027-07-15'))).toBe('bezet')
  })
  it('is de dag erna meteen vrij', () => {
    expect(actieve(a, '2027-07-16')).toHaveLength(0)
    expect(fout(() => voegToe(a, 'x', nieuw('2027-08-20', '2027-08-22'), '2027-07-16'))).toBe('geen fout')
  })
  it('kan niet voor vandaag', () =>
    expect(fout(() => voegToe(leeg, 'x', nieuw(VANDAAG, '2027-07-03', { soort: 'optie' }), VANDAAG))).toBe('ongeldig'))
  it('begint niet opnieuw te tellen bij aanpassen', () => {
    const b = wijzig(a, 'b0', nieuw('2027-08-21', '2027-08-23', { soort: 'optie' }), '2027-07-10').boekingen[0]!
    expect(vervaltOp(b)).toBe('2027-07-15')
  })
  it('vervalt niet meer als hij definitief is', () => {
    const b = wijzig(a, 'b0', nieuw('2027-08-20', '2027-08-22'), '2027-07-10')
    expect(actieve(b, '2027-08-01')).toHaveLength(1)
  })
})

describe('grenzen van het seizoen', () => {
  const winter = '2026-12-28'
  it.each([
    ['2027-04-01', '2027-04-03', true],
    ['2027-03-31', '2027-04-03', false],
    ['2027-10-29', '2027-10-31', true],
    ['2027-10-30', '2027-11-01', false],
    ['2027-10-31', '2027-11-01', false],
  ])('%s t/m %s', (van, tot, mag) => {
    expect(isVrij([], van, tot, winter)).toBe(mag)
    expect(fout(() => voegToe(leeg, 'x', nieuw(van, tot), winter))).toBe(mag ? 'geen fout' : 'ongeldig')
  })
  it('de lijst begint in de winter op 1 april en eindigt op 31 oktober', () =>
    expect(regels([], winter)).toEqual([{ soort: 'vrij', van: '2027-04-01', tot: '2027-10-31', nachten: 213 }]))
  it('boekt niet in het verleden', () =>
    expect(fout(() => voegToe(leeg, 'x', nieuw('2027-06-30', '2027-07-03'), VANDAAG))).toBe('ongeldig'))
})

describe('aanpassen, verwijderen en terughalen', () => {
  const a = met(nieuw('2027-07-02', '2027-07-05'), nieuw('2027-07-05', '2027-07-08', { naam: 'Gast B' }))
  it('zit zichzelf niet in de weg', () =>
    expect(wijzig(a, 'b0', nieuw('2027-07-03', '2027-07-05'), VANDAAG).boekingen[0]!.van).toBe('2027-07-03'))
  it('kan niet over een ander heen', () =>
    expect(fout(() => wijzig(a, 'b0', nieuw('2027-07-02', '2027-07-06'), VANDAAG))).toBe('bezet'))
  it('laat wie er al is de vertrekdag aanpassen', () =>
    expect(fout(() => wijzig(a, 'b0', nieuw('2027-07-02', '2027-07-04'), '2027-07-03'))).toBe('geen fout'))
  it('zet een verwijderde boeking terug', () => {
    const weg = verwijder(a, 'b0', VANDAAG)
    expect(actieve(weg, VANDAAG)).toHaveLength(1)
    expect(prullenbak(weg, VANDAAG)).toHaveLength(1)
    expect(actieve(zetTerug(weg, a.boekingen[0]!, VANDAAG), VANDAAG)).toHaveLength(2)
  })
  it('zet niets terug over een nieuwe boeking heen', () => {
    const vol = voegToe(verwijder(a, 'b0', VANDAAG), 'x', nieuw('2027-07-03', '2027-07-04'), VANDAAG)
    expect(fout(() => zetTerug(vol, a.boekingen[0]!, VANDAAG))).toBe('bezet')
  })
  it('bewaart verwijderde boekingen 30 dagen', () => {
    const weg = verwijder(a, 'b0', VANDAAG)
    expect(opgeruimd(weg, '2027-07-31').boekingen).toHaveLength(2)
    expect(opgeruimd(weg, '2027-08-01').boekingen).toHaveLength(1)
  })
})

describe('vertrekdag na een andere aankomstdag', () => {
  const bezet = actieve(met(nieuw('2027-07-10', '2027-07-15')), VANDAAG)
  it.each([
    ['de oude vertrekdag past nog', '2027-07-20', '2027-07-18', '2027-07-25', '2027-07-25'],
    ['later dan het oude vertrek: evenveel nachten', '2027-08-03', '2027-07-18', '2027-07-25', '2027-08-10'],
    ['er zit een boeking tussen: evenveel nachten', '2027-07-02', '2027-07-18', '2027-07-22', '2027-07-06'],
    ['tot de volgende boeking als er minder vrij is', '2027-07-08', '2027-07-18', '2027-07-25', '2027-07-10'],
    ['tot het einde van het seizoen', '2027-10-30', '2027-07-18', '2027-07-25', '2027-10-31'],
  ])('%s', (_, van, oudVan, oudTot, verwacht) => {
    expect(vertrekNa(bezet, van, { van: oudVan, tot: oudTot }, VANDAAG)).toBe(verwacht)
  })
})
