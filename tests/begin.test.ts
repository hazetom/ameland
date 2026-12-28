import { describe, expect, it } from 'vitest'
import { type Boeking, isVrij, wijzig } from '../src/kern/boekingen'
import { eersteMaand } from '../src/kern/seizoen'
import { begin, zonderVoorbeelden } from '../src/opslag/begin'

const b = (id: string, van: string, tot: string): Boeking => ({ id, van, tot, naam: 'Test', soort: 'definitief' })

describe('alleen echte gegevens', () => {
  it('begint zonder verzonnen briefjes en foto\'s', () => {
    expect(begin().post).toEqual([])
    expect(begin().gastenboek).toEqual([])
  })
  it('haalt oude voorbeelden weg en laat staan wat iemand zelf invulde', () => {
    const g = zonderVoorbeelden({ ...begin(), agenda: { boekingen: [b('voorbeeld-3', '2027-05-14', '2027-05-17'), b('abc', '2027-07-08', '2027-07-11')] } })
    expect(g.agenda.boekingen.some((q) => q.id === 'voorbeeld-3')).toBe(false)
    expect(g.agenda.boekingen.some((q) => q.id === 'abc')).toBe(true)
  })
})

describe('een boeking die al vaststaat voor het seizoen', () => {
  const vroeg = b('p', '2027-03-26', '2027-03-29')
  it('is te zien in de kalender en aan te passen', () => {
    expect(eersteMaand([vroeg])).toBe('2027-03')
    expect(eersteMaand([])).toBe('2027-04')
    expect(wijzig({ boekingen: [vroeg] }, 'p', { ...vroeg, tot: '2027-03-30' }, '2027-01-01').boekingen[0]!.tot).toBe('2027-03-30')
  })
  it('maakt maart niet boekbaar voor anderen', () =>
    expect(isVrij([vroeg], '2027-03-29', '2027-03-31', '2027-01-01')).toBe(false))
})
