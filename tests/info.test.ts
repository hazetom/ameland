import { describe, expect, it } from 'vitest'
import { afvaarten, overTekst, plekVanBoot, volgendeBoot } from '../src/kern/boten'
import { klok, minuten, moment, plus, tijdstip, verschil } from '../src/kern/datum'
import { getijOp, golf, hoogteOp, volgende } from '../src/kern/getij'
import { GETIJ, SEIZOEN } from '../src/kern/gegevens'
import { evenementen, isVakantie, openNu, vakantieTekst } from '../src/kern/seizoen'
import { leesWeer, weerCode, windkracht } from '../src/kern/weer'
import { zon, zonDeel } from '../src/kern/zon'

const nu = { datum: '2027-07-01', min: 640 }

describe('datums', () => {
  it('rekent goed over de zomertijd heen', () => {
    expect(plus('2027-03-27', 2)).toBe('2027-03-29')
    expect(plus('2027-10-30', 2)).toBe('2027-11-01')
    expect(verschil('2027-04-01', '2027-10-31')).toBe(213)
  })
  it('gebruikt Nederlandse tijd', () => {
    expect(moment(new Date('2027-06-30T22:30:00Z'))).toEqual({ datum: '2027-07-01', min: 30 })
    expect(moment(new Date('2027-12-31T22:30:00Z'))).toEqual({ datum: '2027-12-31', min: 1410 })
  })
  it('gaat heen en terug tussen klok en tijdstip', () => {
    for (const d of ['2027-01-15', '2027-03-28', '2027-07-01', '2027-10-31'])
      expect(moment(tijdstip(d, 640))).toEqual({ datum: d, min: 640 })
  })
})

describe('boottijden per dagsoort en periode', () => {
  const t = (d: string, r: 'naarAmeland' | 'naarHolwert', s: 'boot' | 'sneldienst') => afvaarten(d, r, s).map(klok)
  const SNEL = ['7.00', '8.00', '10.15', '13.15', '16.15', '17.45', '19.15', '20.30']
  const SNEL_WEEKEND = ['8.00', '10.15', '13.15', '17.45', '19.15', '20.30']

  it('doordeweeks', () => {
    expect(t('2027-07-09', 'naarAmeland', 'boot')).toEqual(['7.15', '9.45', '12.15', '14.45', '17.15', '19.45'])
    expect(t('2027-07-13', 'naarHolwert', 'boot')).toEqual(['6.00', '8.30', '11.00', '13.30', '16.00', '18.30'])
  })
  it('zaterdag in het seizoen een boot meer dan in de winter', () => {
    expect(t('2027-07-24', 'naarAmeland', 'boot')[0]).toBe('7.15')
    expect(t('2027-03-27', 'naarAmeland', 'boot')[0]).toBe('9.45')
  })
  it('zondag geen vroege boot', () => expect(t('2027-07-25', 'naarHolwert', 'boot')[0]).toBe('8.30'))
  it('feestdag vaart als zondag (Hemelvaart, donderdag)', () => {
    expect(t('2027-05-06', 'naarAmeland', 'boot')[0]).toBe('9.45')
    expect(t('2027-05-06', 'naarAmeland', 'sneldienst')).toEqual(SNEL_WEEKEND.slice(0, -1))
    expect(t('2027-03-29', 'naarHolwert', 'boot')[0]).toBe('8.30')
  })
  // In de pdf geldt de periode alleen voor de laatste vaart van de dag.
  it('sneldienst vaart het hele jaar, de laatste maandag t/m donderdag alleen in juli en augustus', () => {
    expect(t('2027-06-30', 'naarAmeland', 'sneldienst')).toEqual(SNEL.slice(0, -1))
    expect(t('2027-07-01', 'naarAmeland', 'sneldienst')).toEqual(SNEL)
    expect(t('2027-08-31', 'naarAmeland', 'sneldienst')).toEqual(SNEL)
    expect(t('2027-09-01', 'naarAmeland', 'sneldienst')).toEqual(SNEL.slice(0, -1))
    expect(t('2027-07-01', 'naarHolwert', 'sneldienst')).toEqual(['6.30', '7.30', '9.00', '12.30', '15.30', '17.00', '18.45', '20.00'])
  })
  it('laatste sneldienst op vrijdag van april t/m oktober', () => {
    expect(t('2027-03-19', 'naarAmeland', 'sneldienst')).toEqual(SNEL.slice(0, -1))
    expect(t('2027-04-02', 'naarAmeland', 'sneldienst')).toEqual(SNEL)
    expect(t('2027-10-29', 'naarAmeland', 'sneldienst')).toEqual(SNEL)
    expect(t('2027-11-05', 'naarAmeland', 'sneldienst')).toEqual(SNEL.slice(0, -1))
  })
  it('laatste sneldienst in het weekend alleen in juli en augustus', () => {
    expect(t('2027-06-26', 'naarAmeland', 'sneldienst')).toEqual(SNEL_WEEKEND.slice(0, -1))
    expect(t('2027-07-24', 'naarAmeland', 'sneldienst')).toEqual(SNEL_WEEKEND)
    expect(t('2027-07-25', 'naarHolwert', 'sneldienst')).toEqual(['7.30', '9.00', '12.30', '17.00', '18.45', '20.00'])
    expect(t('2027-09-04', 'naarAmeland', 'sneldienst')).toEqual(SNEL_WEEKEND.slice(0, -1))
  })
  it('op 6 en 7 december vervalt de laatste vaart', () => {
    expect(t('2027-12-06', 'naarAmeland', 'boot').at(-1)).toBe('17.15')
    expect(t('2027-12-07', 'naarHolwert', 'sneldienst').at(-1)).toBe('17.00')
    expect(t('2027-12-08', 'naarAmeland', 'boot').at(-1)).toBe('19.45')
  })
  it('kent geen tijden buiten de dienstregeling', () => {
    expect(afvaarten('2026-12-28', 'naarAmeland', 'boot')).toEqual([])
    expect(volgendeBoot({ datum: '2026-12-28', min: 600 }, 'naarAmeland')).toBeNull()
  })
})

describe('volgende boot', () => {
  it('klopt met het ontwerp, donderdag 1 juli 10.40', () => {
    const heen = volgendeBoot(nu, 'naarAmeland')!, terug = volgendeBoot(nu, 'naarHolwert')!
    expect([klok(heen.tijd), overTekst(heen, nu.datum), klok(heen.vorige)]).toEqual(['12.15', 'over 1 uur 35', '9.45'])
    expect(heen.daarna.map(klok)).toEqual(['14.45', '17.15', '19.45'])
    expect(heen.sneldienst.map(klok)).toEqual(['13.15', '16.15', '17.45'])
    expect([klok(terug.tijd), overTekst(terug, nu.datum)]).toEqual(['11.00', 'over 20 minuten'])
    expect(terug.sneldienst.map(klok)).toEqual(['12.30', '15.30', '17.00'])
  })
  it('gaat na de laatste boot naar morgen', () => {
    const b = volgendeBoot({ datum: '2027-07-03', min: minuten('21:00') }, 'naarAmeland')!
    expect([b.datum, klok(b.tijd), overTekst(b, '2027-07-03'), klok(b.vorige)]).toEqual(['2027-07-04', '9.45', 'morgen', '19.45'])
  })
  it('weet waar de boot is', () => {
    expect(plekVanBoot(nu)).toBe(1)
    expect(plekVanBoot({ datum: nu.datum, min: minuten('11:25') })).toBeCloseTo(0.5)
    expect(plekVanBoot({ datum: nu.datum, min: minuten('12:00') })).toBe(0)
  })
})

describe('getij van een hele dag', () => {
  it('geeft eb en vloed om en om, op volgorde', () => {
    expect(getijOp('2027-07-01').map((s) => [klok(s.min), s.soort])).toEqual([
      ['1.11', 'eb'], ['7.26', 'vloed'], ['13.41', 'eb'], ['19.40', 'vloed'],
    ])
  })
  it('is er voor elke dag van het seizoen', () => {
    for (let d = SEIZOEN.van; d <= SEIZOEN.tot; d = plus(d, 1)) {
      const s = getijOp(d)
      expect(s.length, d).toBeGreaterThanOrEqual(3)
      s.slice(1).forEach((q, i) => expect(q.soort, d).not.toBe(s[i]!.soort))
      expect(golf(d, 358, 118, 27, 91), d).not.toBeNull()
      expect(hoogteOp(d, 0), d).not.toBeNull()
      expect(hoogteOp(d, 1440), d).not.toBeNull()
    }
    expect(Object.keys(GETIJ.dagen)).toHaveLength(222)
  })
  it('raakt de bekende standen precies en loopt ertussen vloeiend', () => {
    expect(hoogteOp('2027-07-01', minuten('07:26'))).toBeCloseTo(74)
    expect(hoogteOp('2027-07-01', minuten('13:41'))).toBeCloseTo(-102)
    const h = hoogteOp('2027-07-01', 640)!
    expect(h).toBeGreaterThan(-102)
    expect(h).toBeLessThan(74)
  })
  it('vindt de volgende eb, ook als die pas morgen is', () => {
    expect(klok(volgende('2027-07-01', 640, 'eb')!.min)).toBe('13.41')
    expect(volgende('2027-07-01', 1380, 'eb')!.min).toBeGreaterThan(1440)
  })
})

describe('zon, openingstijden en vakanties', () => {
  it('zon onder rond 22.08 op 1 juli', () => {
    expect(Math.abs(zon('2027-07-01').onder - minuten('22:08'))).toBeLessThanOrEqual(2)
    expect(zonDeel('2027-07-01', 640)).toBeCloseTo(0.325, 1)
    expect(zonDeel('2027-07-01', 1400)).toBeNull()
  })
  it('wat er open is', () => {
    const op = (naam: string, datum: string, min: number) => openNu({ datum, min }).find((o) => o.naam.startsWith(naam))
    expect(openNu(nu).map((o) => o.tekst)).toEqual(['open tot 18.00', 'open tot 22.00', 'open tot 12.00', 'open tot 17.00'])
    expect(op('Fietsverhuur', nu.datum, 750)).toMatchObject({ open: false, tekst: 'open om 13.00' })
    expect(op('Supermarkt', nu.datum, 1350)).toMatchObject({ open: false, tekst: 'morgen om 8.00' })
    expect(op('Receptie', '2026-12-28', 640)).toMatchObject({ open: false, tekst: 'vanaf 1 april' })
    expect(op('Receptie', '2027-11-02', 640)).toMatchObject({ open: false, tekst: 'gesloten' })
  })
  it('de Jumbo is op zondag dicht', () => {
    const jumbo = (datum: string, min: number) => openNu({ datum, min })[0]!.tekst
    expect(jumbo('2027-07-03', 600)).toBe('open tot 17.00')
    expect(jumbo('2027-07-03', 1100)).toBe('maandag om 8.30')
    expect(jumbo('2027-07-04', 600)).toBe('morgen om 8.30')
    expect(jumbo('2026-12-31', 600)).toBe('open tot 16.30')
    expect(jumbo('2027-01-01', 600)).toBe('morgen om 8.30')
  })
  it('schoolvakanties', () => {
    expect([isVakantie('2027-07-09'), isVakantie('2027-07-10'), isVakantie('2027-09-05'), isVakantie('2027-09-06')])
      .toEqual([false, true, true, false])
    expect(vakantieTekst('2027-07')).toBe('Zomervakantie: Noord 10, Midden 17, Zuid 24 juli')
    expect(vakantieTekst('2027-06')).toBeNull()
  })
  it('evenementen van deze maand, anders het eerstvolgende', () => {
    expect(evenementen('2027-07-01').map((e) => e.naam)).toEqual(['MadNes Festival'])
    expect(evenementen('2027-04-10')).toHaveLength(2)
    expect(evenementen('2027-09-10')).toEqual([])
  })
})

describe('weer', () => {
  it('leest het antwoord van Open-Meteo', () => {
    const w = leesWeer(
      {
        current: { temperature_2m: 18.6, weather_code: 2, wind_speed_10m: 6 },
        daily: {
          time: ['2027-07-01', '2027-07-02'], weather_code: [61, null],
          temperature_2m_max: [19.4, 20], temperature_2m_min: [13.6, 14],
        },
      },
      1,
    )
    expect(w.nu).toEqual({ temp: 19, tekst: 'Half bewolkt', wind: 4, soort: 'half' })
    expect(w.dagen).toEqual([{ datum: '2027-07-01', hoog: 19, laag: 14, soort: 'regen' }])
  })
  it('vertaalt codes en wind', () => {
    expect(weerCode(95).tekst).toBe('Onweer')
    expect([0, 1, 5.5, 33].map(windkracht)).toEqual([0, 1, 4, 12])
  })
})
