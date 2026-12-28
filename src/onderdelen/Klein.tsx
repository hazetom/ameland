import type { ReactNode } from 'react'
import { ga, type Route } from '../route'
import { Icoon, type IcoonNaam } from './Icoon'

/** Titel met een terugpijl, zoals bij het boekingsformulier. */
export const Titelbalk = ({ titel, naar, terug }: { titel: string; naar: string; terug: Route }) => (
  <div className="titelbalk">
    <button type="button" className="kaal" aria-label={`Terug naar ${naar}`} onClick={() => ga(terug)}>
      <Icoon naam="links" dik={2.2} />
    </button>
    <h1 tabIndex={-1}>{titel}</h1>
  </div>
)

export const Fout = ({ id, children }: { id?: string; children: ReactNode }) =>
  children ? <p className="fout" id={id} role="alert">{children}</p> : null

export const BRIEFJES: Record<'meenemen' | 'repareren' | 'letop', string> = {
  meenemen: 'Meenemen', repareren: 'Repareren', letop: 'Let op',
}

export function NaamVeld({ vraag, naam, zet, fout, id = 'naam' }: { vraag: string; naam: string; zet: (n: string) => void; fout?: boolean; id?: string }) {
  return (
    <div>
      <label htmlFor={id} className="vraag">{vraag}</label>
      <div className="veld">
        <span className="zee"><Icoon naam="persoon" dik={1.8} /></span>
        <input
          id={id} className="invoer" type="text" value={naam} maxLength={40} autoComplete="off" required
          aria-invalid={fout} aria-describedby={fout ? `${id}-fout` : undefined}
          onChange={(e) => zet(e.target.value)}
        />
      </div>
      {fout && <Fout id={`${id}-fout`}>Vul nog even een naam in.</Fout>}
    </div>
  )
}

/** Inklapbaar lijstje met dingen die nog terug te halen zijn. */
export function Terughalen({ titel, rijen }: { titel: string; rijen: { id: string; tekst: string; sub: string; icoon?: IcoonNaam; zetTerug: () => void }[] }) {
  if (!rijen.length) return null
  return (
    <details className="terughalen">
      <summary><Icoon naam="rechts" maat={20} dik={2.4} />{titel} ({rijen.length})</summary>
      <ul>
        {rijen.map((r) => (
          <li key={r.id}>
            <span>{r.tekst}<span className="sub">{r.sub}</span></span>
            <button type="button" onClick={r.zetTerug} aria-label={`Zet terug: ${r.tekst}`}>Zet terug</button>
          </li>
        ))}
      </ul>
    </details>
  )
}
