import { useState } from 'react'
import { foutTekst, useApp } from '../appstand'
import { Icoon } from '../onderdelen/Icoon'
import { Fout, Titelbalk } from '../onderdelen/Klein'
import { HONDEN, type Inhoud, nieuwId, TEKST_MAX } from '../opslag/soorten'
import { ga } from '../route'

const GROEPEN: [keyof Inhoud, string][] = [
  ['aankomst', 'Als je aankomt'], ['vertrek', 'Als je weggaat'], ['wel', 'Wel'], ['niet', 'Niet'],
]
const PUNTEN_MAX = 30

export function LijstjesAanpassen() {
  const { g, opslag, meld } = useApp()
  const [inhoud, zet] = useState(g.inhoud)
  const [fout, zetFout] = useState<string | null>(null)
  const pas = (k: keyof Inhoud, doe: (p: Inhoud[typeof k]) => Inhoud[typeof k]) => zet((i) => ({ ...i, [k]: doe(i[k]) }))

  const klaar = async () => {
    const oud = g.inhoud
    const schoon = Object.fromEntries(
      GROEPEN.map(([k]) => [k, inhoud[k].map((p) => ({ ...p, tekst: p.tekst.trim() })).filter((p) => p.tekst)]),
    ) as unknown as Inhoud
    try {
      await opslag.bewaarInhoud(schoon)
      ga({ scherm: 'caravan' }, true)
      meld('Gelukt, de lijstjes zijn aangepast.', () => opslag.bewaarInhoud(oud))
    } catch (e) {
      zetFout(foutTekst(e))
    }
  }
  return (
    <>
      <Titelbalk titel="Lijstjes aanpassen" naar="de caravan" terug={{ scherm: 'caravan' }} />
      <div className="rol">
        <form className="formulier" onSubmit={(e) => (e.preventDefault(), void klaar())}>
          <p>Klopt er iets niet meer? Pas het gerust aan. De hele familie ziet het meteen.</p>
          {GROEPEN.map(([k, titel]) => (
            <section key={k}>
              <h2>{titel}</h2>
              {k === 'niet' && <div className="puntrij"><span className="vast">{HONDEN}. Dit staat vast.</span></div>}
              {inhoud[k].map((p, i) => (
                <div className="puntrij" key={p.id}>
                  <input
                    className="invoer" type="text" value={p.tekst} maxLength={TEKST_MAX} aria-label={`${titel}, regel ${i + 1}`}
                    id={p.id} onChange={(e) => pas(k, (r) => r.map((q) => (q.id === p.id ? { ...q, tekst: e.target.value } : q)))}
                  />
                  <button type="button" className="kaal rood" aria-label={`Haal weg: ${p.tekst || 'lege regel'}`} onClick={() => pas(k, (r) => r.filter((q) => q.id !== p.id))}>
                    <Icoon naam="kruis" dik={2.2} />
                  </button>
                </div>
              ))}
              {inhoud[k].length < PUNTEN_MAX && (
                <button
                  type="button" className="knop rand" style={{ fontSize: 16 }}
                  onClick={() => {
                    const id = nieuwId()
                    pas(k, (r) => [...r, { id, tekst: '' }])
                    setTimeout(() => document.getElementById(id)?.focus())
                  }}
                >
                  <Icoon naam="plus" maat={20} dik={2.4} />Regel erbij
                </button>
              )}
            </section>
          ))}
          <Fout>{fout}</Fout>
          <button type="submit" className="knop">Bewaar</button>
        </form>
      </div>
    </>
  )
}
