import { useEffect, useState } from 'react'
import held from '../../fotos/hero.jpg'
import { foutTekst, useApp } from '../appstand'
import { isVrij, opNacht, prullenbak, regels, vervaltOp } from '../kern/boekingen'
import { dagen, type Datum, dm, nachten, periode, verschil, wd } from '../kern/datum'
import { SEIZOEN } from '../kern/gegevens'
import { binnenSeizoen } from '../kern/seizoen'
import { Icoon } from '../onderdelen/Icoon'
import { Terughalen } from '../onderdelen/Klein'
import { Boot } from '../onderdelen/Tekeningen'
import { useToestel } from '../opslag/toestel'
import { ga } from '../route'
import { Kalender } from './Kalender'

interface Keuze {
  /** JJJJ-MM, leeg betekent de maand van vandaag. */
  maand: string | null
  beeld: 'kalender' | 'lijst'
  van: Datum | null
  tot: Datum | null
}
// Blijft staan als je even naar een ander scherm gaat.
let bewaard: Keuze = { maand: null, beeld: 'kalender', van: null, tot: null }
export const wisKeuze = (maand?: string) => {
  bewaard = { maand: maand ?? bewaard.maand, beeld: 'kalender', van: null, tot: null }
}

function Stand() {
  const { bezet, nu } = useApp()
  const nuDaar = opNacht(bezet, nu.datum)
  const open = nu.datum >= SEIZOEN.van && nu.datum < SEIZOEN.tot
  return (
    <span className="stand">
      <span className={`stip ${nuDaar ? 'bezet' : open ? '' : 'dicht'}`} />
      <strong>
        {nuDaar
          ? `Nu: ${nuDaar.naam}, t/m ${dm(nuDaar.tot)}`
          : open
            ? 'Vandaag vrij'
            : nu.datum < SEIZOEN.van
              ? `Open vanaf ${dm(SEIZOEN.van)}`
              : 'Tot volgend seizoen!'}
      </strong>
    </span>
  )
}

export function Boeken() {
  const { g, bezet, nu, opslag, meld, bekijk } = useApp()
  const { mijn } = useToestel()
  const [k, zet] = useState(bewaard)
  const [tip, zetTip] = useState<string | null>(null)
  const pas = (deel: Partial<Keuze>) => {
    bewaard = { ...k, ...deel }
    zet(bewaard)
    zetTip(null)
  }

  // Een ander kan de gekozen dagen net geboekt hebben.
  const nogGoed = !k.van || (k.tot ? isVrij(bezet, k.van, k.tot, nu.datum) : !opNacht(bezet, k.van) && k.van >= nu.datum)
  useEffect(() => {
    if (nogGoed) return
    pas({ van: null, tot: null })
    zetTip('Ai, die dagen zijn net weggekaapt. Kies even andere dagen.')
  }, [nogGoed])

  const { van, tot } = nogGoed ? k : { van: null, tot: null }
  const kies = (d: Datum) => {
    if (van && !tot && isVrij(bezet, van, d, nu.datum)) return pas({ tot: d })
    const ander = opNacht(bezet, d)
    if (ander) return bekijk(ander.id)
    if (d < SEIZOEN.van || d >= SEIZOEN.tot) return zetTip(`Dan is de camping dicht. Boeken kan van ${dm(SEIZOEN.van)} t/m ${dm(SEIZOEN.tot)}.`)
    if (d < nu.datum) return zetTip('Die dag is al voorbij.')
    pas({ van: d, tot: null })
  }
  const naarFormulier = (a: Datum, b: Datum) => ga({ scherm: 'formulier', van: a, tot: b })
  const komend = bezet.find((b) => b.tot > nu.datum)
  const lijst = k.beeld === 'lijst'

  return (
    <>
      <div className="rol">
        <div className="held">
          <img src={held} alt="De witte caravan met openstaande deuren, tafel en stoelen op het houten terras" />
          <svg height="40" viewBox="0 0 390 40" preserveAspectRatio="none" aria-hidden="true">
            <path d="M0 18C60 2 120 4 190 16S330 32 390 8V40H0Z" fill="#F3E9D2" />
            <path d="M0 28C60 12 120 14 190 26S330 40 390 18V40H0Z" fill="#FFFFFF" />
          </svg>
          <Stand />
        </div>
        <Kalender
          maand={k.maand ?? (komend && komend.van < SEIZOEN.van ? komend.van : binnenSeizoen(nu.datum)).slice(0, 7)} naarMaand={(maand) => pas({ maand })}
          van={van} tot={tot} kies={kies} verborgen={lijst}
          schakel={
            <div className="seg">
              <button type="button" aria-pressed={!lijst} onClick={() => pas({ beeld: 'kalender' })}>Kalender</button>
              <button type="button" aria-pressed={lijst} onClick={() => pas({ beeld: 'lijst' })}>Lijst</button>
            </div>
          }
        />
        {lijst && (
          <div className="lijst">
            {regels(bezet, nu.datum).map((r) => {
              if (r.soort === 'vrij')
                return (
                  <button
                    key={r.van} type="button" className="vrij"
                    onClick={() => {
                      pas({ van: r.van, tot: r.tot, maand: r.van.slice(0, 7) })
                      naarFormulier(r.van, r.tot)
                    }}
                  >
                    <span>
                      <strong>{periode(r.van, r.tot)}</strong>
                      <span className="sub">Vrij, {nachten(r.nachten)}</span>
                    </span>
                    <span className="boek">Boek<Icoon naam="rechts" maat={20} dik={2.4} /></span>
                  </button>
                )
              const b = r.boeking, einde = vervaltOp(b)
              return (
                <button key={b.id} type="button" className="bezetrij" onClick={() => bekijk(b.id)}>
                  <span>
                    <span className={`stip ${mijn.includes(b.id) ? 'mijn' : ''}`} />
                    <span>
                      <strong>{b.naam}{einde && ', optie'}</strong>
                      {einde && <span className="sub">{nogGeldig(nu.datum, einde)}</span>}
                    </span>
                  </span>
                  <span className="wanneer">{periode(b.van, b.tot)}</span>
                </button>
              )
            })}
            <Terughalen
              titel="Verwijderde boekingen"
              rijen={prullenbak(g.agenda, nu.datum).map((b) => ({
                id: b.id, tekst: b.naam, sub: periode(b.van, b.tot),
                zetTerug: () =>
                  void opslag.zetBoekingTerug(b).then(
                    () => meld(`De boeking van ${b.naam} staat er weer in.`),
                    (e) => meld(foutTekst(e)),
                  ),
              }))}
            />
          </div>
        )}
      </div>
      <div className="boekbalk">
        {van && tot ? (
          <>
            <div className="reis">
              <span><span className="klein">{wd(van)}</span><strong>{dm(van)}</strong></span>
              <svg width="64" height="26" viewBox="0 0 64 26" aria-hidden="true" style={{ flex: '1 1 30px' }}>
                <path d="M0 21H64" stroke="#8FB0BD" strokeWidth="2" strokeDasharray="2 5" strokeLinecap="round" />
                <Boot x={14} y={3} schaal={0.7} />
              </svg>
              <span><span className="klein">{wd(tot)}</span><strong>{dm(tot)}</strong></span>
            </div>
            <button type="button" className="knop" onClick={() => naarFormulier(van, tot)}>Boek</button>
          </>
        ) : (
          <p role="status">{tip ?? (van ? 'Gezellig! En wanneer ga je weer?' : 'Wanneer kom je? Tik de dag aan')}</p>
        )}
      </div>
    </>
  )
}

export const nogGeldig = (vandaag: Datum, einde: Datum): string => {
  const n = verschil(vandaag, einde)
  return n === 0 ? 'nog tot vanavond' : `nog ${dagen(n)}`
}
