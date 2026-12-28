import { type ReactNode, useEffect, useRef, useState } from 'react'
import { useApp } from '../appstand'
import { type Boeking, opNacht, vervaltOp } from '../kern/boekingen'
import { dag, type Datum, jaar, label, maak, maand as maandVan, MAANDEN, maandKort, plus, verschil, weekdag } from '../kern/datum'
import { SEIZOEN } from '../kern/gegevens'
import { eersteMaand, isVakantie, vakantieTekst } from '../kern/seizoen'
import { Icoon } from '../onderdelen/Icoon'
import { useToestel } from '../opslag/toestel'
import { nogGeldig } from './Boeken'

const LETTER = "600 13px 'Hanken Grotesk Variable'"
let pen: CanvasRenderingContext2D | null = null
function breedte(tekst: string): number {
  pen ??= document.createElement('canvas').getContext('2d')!
  pen.font = LETTER
  return pen.measureText(tekst).width
}

/** Een naam staat alleen in een balk als hij er helemaal in past. */
/** Steeds een woord korter: 'Jan en Bea Smit', 'Jan en Bea', 'Jan'. */
const korter = (naam: string): string[] => {
  const w = naam.split(' ')
  return w.map((_, i) => w.slice(0, w.length - i).join(' ')).filter((t) => !/ (en|&|\+|van|de|den|der)$/.test(t))
}
const passendeTekst = (b: Boeking, ruimte: number, vandaag: Datum): string => {
  const einde = vervaltOp(b)
  const keuzes = einde ? [`${b.naam}, optie, ${nogGeldig(vandaag, einde)}`, `${b.naam}, optie`, ...korter(b.naam)] : korter(b.naam)
  // 7 pixels links, 7 rechts, en een beetje speling voor de rand.
  return keuzes.find((t) => breedte(t) <= ruimte - 16) ?? ''
}

interface Props {
  maand: string
  naarMaand: (m: string) => void
  van: Datum | null
  tot: Datum | null
  kies: (d: Datum) => void
  /** In de lijst blijft alleen de kop staan. */
  verborgen: boolean
  schakel: ReactNode
}

export function Kalender({ maand, naarMaand, van, tot, kies, verborgen, schakel }: Props) {
  const { bezet, nu } = useApp()
  const { mijn } = useToestel()
  const vak = useRef<HTMLDivElement>(null)
  const [breed, zetBreed] = useState(366)
  const [, letterKlaar] = useState(false)

  useEffect(() => {
    void document.fonts.load(LETTER).then(() => letterKlaar(true))
  }, [])
  useEffect(() => {
    if (!vak.current) return
    const kijk = new ResizeObserver(([e]) => zetBreed(e!.contentRect.width))
    kijk.observe(vak.current)
    return () => kijk.disconnect()
  }, [verborgen])

  const eerste = `${maand}-01`
  const j = jaar(eerste), m = maandVan(eerste)
  const start = plus(eerste, -((weekdag(eerste) + 6) % 7))
  const weken = Math.ceil(verschil(start, maak(j, m + 1, 1)) / 7)
  const rh = weken > 5 ? 48 : 58, bol = Math.min(32, rh - 24)
  const anderMaand = (n: number) => naarMaand(maak(j, m + n, 1).slice(0, 7))

  const kop = (
    <div className="boekkop">
      {verborgen ? (
        <h1 tabIndex={-1}>Vrij en bezet</h1>
      ) : (
        <div className="maandkeus">
          <button type="button" className="kaal" aria-label="Vorige maand" disabled={maand <= eersteMaand(bezet)} onClick={() => anderMaand(-1)}>
            <Icoon naam="links" maat={20} dik={2.2} />
          </button>
          <h1 tabIndex={-1} aria-live="polite">
            <span className="lang">{MAANDEN[m - 1]}</span><span className="kort">{maandKort(eerste)}</span> {j}
          </h1>
          <button type="button" className="kaal" aria-label="Volgende maand" disabled={maand >= SEIZOEN.tot.slice(0, 7)} onClick={() => anderMaand(1)}>
            <Icoon naam="rechts" maat={20} dik={2.2} />
          </button>
        </div>
      )}
      {schakel}
    </div>
  )
  if (verborgen) return kop

  const uitleg = (d: Datum): string => {
    const b = opNacht(bezet, d)
    if (d === van) return 'gekozen als aankomstdag'
    if (d === tot) return 'gekozen als vertrekdag'
    if (b) return `${b.soort === 'optie' ? 'optie van' : 'bezet door'} ${b.naam}`
    return d < nu.datum || d < SEIZOEN.van || d >= SEIZOEN.tot ? 'niet te boeken' : 'vrij'
  }
  const laatste = plus(start, weken * 7 - 1)
  const opties = bezet.filter((b) => b.soort === 'optie' && b.van <= laatste && b.tot >= start)

  return (
    <>
      {kop}
      <div className="kalender" ref={vak} style={{ '--rh': `${rh}px`, '--bol': `${bol}px` } as React.CSSProperties}>
        <div className="weekkop" aria-hidden="true">
          {['ma', 'di', 'wo', 'do', 'vr', 'za', 'zo'].map((d) => <span key={d}>{d}</span>)}
        </div>
        {Array.from({ length: weken }, (_, w) => {
          const ws = plus(start, w * 7), we = plus(ws, 6)
          return (
            <div className="week" key={ws}>
              <div className="dagen">
                {Array.from({ length: 7 }, (_, i) => {
                  const d = plus(ws, i), hier = d.slice(0, 7) === maand
                  const dof = !hier || d < nu.datum || d < SEIZOEN.van || d > SEIZOEN.tot
                  const klasse = [
                    'dag',
                    dof && 'dof',
                    hier && isVakantie(d) && 'vakantie',
                    d === nu.datum && 'vandaag',
                    (d === van || d === tot) && 'punt',
                    van && tot && (d === van ? 'begin' : d === tot ? 'eind' : d > van && d < tot && 'midden'),
                  ].filter(Boolean).join(' ')
                  return (
                    <button
                      key={d} type="button" className={klasse} onClick={() => kies(d)}
                      aria-label={`${label(d)}, ${uitleg(d)}`} aria-current={d === nu.datum ? 'date' : undefined}
                    >
                      <span>{dag(d)}</span>
                    </button>
                  )
                })}
              </div>
              <div className="balken" aria-hidden="true">
                {bezet.filter((b) => b.van <= we && b.tot >= ws).map((b) => {
                  const begint = b.van >= ws, eindigt = b.tot <= we
                  const c1 = begint ? 2 * verschil(ws, b.van) + 2 : 1
                  const c2 = eindigt ? 2 * verschil(ws, b.tot) + 2 : 15
                  const klasse = ['balk', begint && 'van', eindigt && 'tot', b.soort === 'optie' && 'optie', mijn.includes(b.id) && 'mijn']
                  return (
                    <span key={b.id} className={klasse.filter(Boolean).join(' ')} style={{ gridColumn: `${c1} / ${c2}` }}>
                      {passendeTekst(b, ((c2 - c1) / 14) * breed, nu.datum)}
                    </span>
                  )
                })}
              </div>
            </div>
          )
        })}
        <p className="uitleg">
          {vakantieTekst(maand) ? <><i />{vakantieTekst(maand)}</> : 'Geen schoolvakantie, lekker rustig'}
        </p>
        {opties.map((b) => (
          <p className="uitleg" key={b.id}>
            <i className={`optie ${mijn.includes(b.id) ? 'mijn' : ''}`} />Optie van {b.naam}, {nogGeldig(nu.datum, vervaltOp(b)!)}
          </p>
        ))}
      </div>
    </>
  )
}
