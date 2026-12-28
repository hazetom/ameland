import { useApp } from '../appstand'
import type { Boeking } from '../kern/boekingen'
import { periodeMetDag, verschil } from '../kern/datum'
import { agendaBestand, deelTekst } from '../kern/delen'
import { LOS_BESTAND } from '../instellingen'
import { Icoon } from '../onderdelen/Icoon'
import { Tafereel } from '../onderdelen/Tekeningen'
import { onthoud } from '../opslag/toestel'
import { ga } from '../route'

function zetInAgenda(b: Boeking) {
  const url = URL.createObjectURL(new Blob([agendaBestand(b, new Date())], { type: 'text/calendar;charset=utf-8' }))
  const a = document.createElement('a')
  a.href = url
  a.download = 'caravan-ameland.ics'
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}

export function Geboekt({ id }: { id: string }) {
  const { bezet, nu, meld, deel } = useApp()
  const b = bezet.find((q) => q.id === id)
  const terug = <button type="button" className="knop tekst" onClick={() => ga({ scherm: 'boeken' })}>Terug naar de kalender</button>
  if (!b)
    return (
      <div className="rol">
        <div className="klaar-onder" style={{ paddingTop: 24 }}>
          <h1 className="kop1" tabIndex={-1}>Deze boeking is er niet meer</h1>
          {terug}
        </div>
      </div>
    )
  const nog = Math.max(0, verschil(nu.datum, b.van))
  return (
    <div className="rol">
      <Tafereel hoogte={290} water={214} golven={[246, 268]} bootX={168} zon={{ x: 96, y: 128 }} klasse="klaar">
        <h1 className="kop1" style={{ fontSize: 32 }} tabIndex={-1}>
          {b.soort === 'optie' ? 'Je optie staat erin' : 'Geboekt, veel plezier!'}
        </h1>
        <p>{periodeMetDag(b.van, b.tot)}, {b.naam}</p>
      </Tafereel>
      <div className="klaar-onder">
        <div>
          <p className="ballon">{deelTekst(b)}</p>
          <button type="button" className="knop" onClick={() => deel(b)}>
            <Icoon naam="praat" />Deel met wie je wilt
          </button>
          <button type="button" className="knop rand" style={{ marginTop: 10 }} onClick={() => (LOS_BESTAND ? meld('Dat kan niet in deze deelversie, wel in de echte app.') : zetInAgenda(b))}>
            <Icoon naam="kalender" maat={22} dik={1.9} />Zet in mijn eigen agenda
          </button>
        </div>
        <button
          type="button" className="nachtjes"
          onClick={() => {
            onthoud({ infoKeuze: b.id })
            ga({ scherm: 'info' })
          }}
        >
          {nog > 0 && <b>{nog}</b>}
          <span>
            <strong>{nog === 0 ? 'Vandaag gaan jullie!' : nog === 1 ? 'nachtje slapen' : 'nachtjes slapen'}</strong>
            <span className="sub">Bekijk jullie boten, weer en getij</span>
          </span>
          <span className="rood"><Icoon naam="rechts" dik={2.4} /></span>
        </button>
        {terug}
      </div>
    </div>
  )
}
