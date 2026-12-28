import { useState } from 'react'
import { type Boeking, opNacht } from '../kern/boekingen'
import { dag, type Datum, jaar, label, maak, maand as maandVan, MAANDEN, maandKort, plus, verschil, weekdag } from '../kern/datum'
import { SEIZOEN } from '../kern/gegevens'
import { Venster } from './Venster'

interface Props {
  titel: string
  /** De maand (JJJJ-MM) die als eerste openstaat. */
  begin: string
  /** Vanaf deze dag staan er maanden bovenin. */
  vanaf: Datum
  bezet: Boeking[]
  van: Datum
  /** Alleen bij het kiezen van de vertrekdag: dan kleurt het verblijf in. */
  tot?: Datum
  mag: (d: Datum) => boolean
  kies: (d: Datum) => void
  uitleg?: string
  klaar: string
  sluit: () => void
}

const dagenIn = (maand: string): Datum[] => {
  const eerste = `${maand}-01`
  return Array.from({ length: verschil(eerste, maak(jaar(eerste), maandVan(eerste) + 1, 1)) }, (_, i) => plus(eerste, i))
}

/** Een kleine kalender om snel een andere dag te kiezen. */
export function DagKiezer({ titel, begin, vanaf, bezet, van, tot, mag, kies, uitleg, klaar, sluit }: Props) {
  const [maand, zetMaand] = useState(begin)
  const maanden: string[] = []
  for (let d = `${vanaf.slice(0, 7)}-01`; d <= SEIZOEN.tot; d = maak(jaar(d), maandVan(d) + 1, 1)) maanden.push(d.slice(0, 7))
  const dagen = dagenIn(maand)
  const vol = (d: Datum) => !mag(d) && !!opNacht(bezet, d)

  return (
    <Venster titel={titel} sluit={sluit} klasse="dagkiezer">
      <div className="maanden" role="group" aria-label="Maand">
        {maanden.map((m) => (
          <button
            key={m} type="button" aria-pressed={m === maand} aria-label={MAANDEN[maandVan(m) - 1]}
            disabled={m !== maand && !dagenIn(m).some(mag)} onClick={() => zetMaand(m)}
          >
            {maandKort(m)}
          </button>
        ))}
      </div>
      <div className="weekkop" aria-hidden="true">
        {['ma', 'di', 'wo', 'do', 'vr', 'za', 'zo'].map((d) => <span key={d}>{d}</span>)}
      </div>
      <div className="dagen">
        {dagen.map((d, i) => {
          const klasse = [
            'dag',
            !mag(d) && 'dof',
            vol(d) && 'vol',
            (d === van || d === tot) && 'punt',
            tot && (d === van ? 'begin' : d === tot ? 'eind' : d > van && d < tot && 'midden'),
          ].filter(Boolean).join(' ')
          return (
            <button
              key={d} type="button" className={klasse} disabled={!mag(d)} onClick={() => kies(d)}
              style={i ? undefined : { gridColumnStart: ((weekdag(d) + 6) % 7) + 1 }}
              aria-label={`${label(d)}${vol(d) ? ', bezet' : ''}`} aria-current={d === (tot ?? van) ? 'date' : undefined}
            >
              <span>{dag(d)}</span>
            </button>
          )
        })}
      </div>
      <p className="sub">{uitleg ?? (dagen.some(vol) ? 'Doorgestreept is al bezet.' : '')}</p>
      <button type="button" className="knop rand" onClick={sluit}>{klaar}</button>
    </Venster>
  )
}
