import { useState } from 'react'
import { foutTekst, useApp } from '../appstand'
import { Icoon } from '../onderdelen/Icoon'
import { BRIEFJES, Fout, NaamVeld, Titelbalk } from '../onderdelen/Klein'
import { type BriefjeSoort, TEKST_MAX } from '../opslag/soorten'
import { onthoud, useToestel } from '../opslag/toestel'
import { ga } from '../route'

export function BriefjeSchrijven() {
  const { opslag, meld } = useApp()
  const toestel = useToestel()
  const [soort, zetSoort] = useState<BriefjeSoort>('meenemen')
  const [tekst, zetTekst] = useState('')
  const [naam, zetNaam] = useState(toestel.naam)
  const [mist, zetMist] = useState<'tekst' | 'naam' | null>(null)
  const [fout, zetFout] = useState<string | null>(null)

  const klaar = async () => {
    const leeg = !tekst.trim() ? 'tekst' : !naam.trim() ? 'naam' : null
    zetMist(leeg)
    if (leeg) return document.getElementById(leeg)?.focus()
    try {
      await opslag.schrijfBriefje({ soort, tekst, naam })
      onthoud({ naam: naam.trim() })
      ga({ scherm: 'caravan' }, true)
      meld('Plons! Je briefje ligt op het strand.')
    } catch (e) {
      zetFout(foutTekst(e))
    }
  }
  return (
    <>
      <Titelbalk titel="Briefje schrijven" naar="de caravan" terug={{ scherm: 'caravan' }} />
      <div className="rol">
        <form className="formulier" noValidate onSubmit={(e) => (e.preventDefault(), void klaar())}>
          <div>
            <h2>Wat voor briefje?</h2>
            <div className="keuzes drie">
              {(Object.keys(BRIEFJES) as BriefjeSoort[]).map((s) => (
                <button key={s} type="button" className="keus" aria-pressed={s === soort} onClick={() => zetSoort(s)}>
                  <span className="zee"><Icoon naam={s} dik={1.8} /></span>
                  <strong>{BRIEFJES[s]}</strong>
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="vraag" htmlFor="tekst">Wat wil je de volgende gast vertellen?</label>
            <textarea
              id="tekst" className="invoer" value={tekst} maxLength={TEKST_MAX} aria-invalid={mist === 'tekst'}
              aria-describedby={mist === 'tekst' ? 'tekst-fout' : undefined} onChange={(e) => zetTekst(e.target.value)}
            />
            {mist === 'tekst' && <Fout id="tekst-fout">Je briefje is nog leeg. Schrijf er even iets op.</Fout>}
          </div>
          <NaamVeld vraag="Van wie is het?" naam={naam} zet={zetNaam} fout={mist === 'naam'} />
          <Fout>{fout}</Fout>
          <button type="submit" className="knop">Stop in de fles</button>
        </form>
      </div>
    </>
  )
}
