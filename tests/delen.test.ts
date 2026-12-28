import { describe, expect, it } from 'vitest'
import type { Boeking } from '../src/kern/boekingen'
import { agendaBestand, deelTekst, whatsapp } from '../src/kern/delen'
import { leesCode } from '../src/kern/familiecode'
import { bytes, passend } from '../src/kern/foto'

const b: Boeking = { id: 'a', van: '2027-07-09', tot: '2027-07-13', naam: 'Familie Jansen', soort: 'definitief' }

describe('teksten om te delen', () => {
  it('definitief', () =>
    expect(deelTekst(b)).toBe(
      'Ameland, we komen eraan! 🌊 De caravan is geboekt van vr 9 t/m di 13 juli, door: Familie Jansen.',
    ))
  it('optie', () =>
    expect(deelTekst({ id: 'p', van: '2027-07-16', tot: '2027-07-18', naam: 'Gast C', soort: 'optie', optieSinds: '2027-06-27' })).toBe(
      'Optie op de caravan! 🏖️ Van vr 16 t/m zo 18 juli, door: Gast C. Geldt t/m 11 juli. Wil jij dan ook? Laat het even weten.',
    ))
  it('gaat zonder nummer, zodat je zelf kiest naar wie', () =>
    expect(whatsapp('Hoi & dag')).toBe('https://wa.me/?text=Hoi%20%26%20dag'))
  it('agendabestand loopt t/m de vertrekdag', () => {
    const ics = agendaBestand({ ...b, naam: 'Jan, Piet' }, new Date('2027-07-01T08:40:00Z'))
    expect(ics).toContain('DTSTART;VALUE=DATE:20270709\r\nDTEND;VALUE=DATE:20270714')
    expect(ics).toContain('DTSTAMP:20270701T084000Z')
    expect(ics).toContain('Jan\\, Piet')
  })
})

describe('familiecode', () => {
  const code = 'abcdefghijklmnopqrstuvwx'
  it('leest een link of losse code', () => {
    expect(leesCode(`https://hazetom.github.io/ameland/#f=${code}`)).toBe(code)
    expect(leesCode(`  ${code} `)).toBe(code)
  })
  it('weigert iets anders', () => {
    expect(leesCode('kort')).toBeNull()
    expect(leesCode('https://hazetom.github.io/ameland/')).toBeNull()
  })
})

describe('foto', () => {
  it('past binnen 1400 pixels en vergroot nooit', () => {
    expect(passend(4000, 3000, 1400)).toEqual({ b: 1400, h: 1050 })
    expect(passend(3000, 4000, 1400)).toEqual({ b: 1050, h: 1400 })
    expect(passend(800, 600, 1400)).toEqual({ b: 800, h: 600 })
  })
  it('telt bytes', () => expect(bytes('data:image/jpeg;base64,AAAA')).toBe(3))
})
