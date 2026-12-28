import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AppContext, type AppStand, foutTekst, useWeer } from './appstand'
import { PROEF } from './instellingen'
import { actieve, type Boeking } from './kern/boekingen'
import { type Moment, moment } from './kern/datum'
import { leesCode } from './kern/familiecode'
import { Icoon, type IcoonNaam } from './onderdelen/Icoon'
import { browserKluis } from './opslag/browserkluis'
import { proefOpslag } from './opslag/proef'
import { proefNu, proefStand } from './opslag/proefstand'
import type { Gegevens } from './opslag/soorten'
import { onthoud, useToestel } from './opslag/toestel'
import { ga, TAB, useRoute } from './route'
import { deelMet, DeelVenster } from './onderdelen/Delen'
import { BoekingVenster } from './schermen/BoekingVenster'
import { Boeken } from './schermen/Boeken'
import { Caravan } from './schermen/Caravan'
import { BriefjeSchrijven } from './schermen/BriefjeSchrijven'
import { Familiecode } from './schermen/Familiecode'
import { Formulier } from './schermen/Formulier'
import { FotoToevoegen } from './schermen/FotoToevoegen'
import { Gastenboek } from './schermen/Gastenboek'
import { Geboekt } from './schermen/Geboekt'
import { Info } from './schermen/Info'
import { LijstjesAanpassen } from './schermen/LijstjesAanpassen'
import { Vertrekdag } from './schermen/Vertrekdag'

const nuKlok = (): Moment => moment(PROEF ? proefNu() : new Date())
const opslag = proefOpslag(browserKluis, {
  vandaag: () => nuKlok().datum,
  offline: () => proefStand().offline || !navigator.onLine,
  anderWasEerder: () => proefStand().anderWasEerder,
})

// Binnengekomen met de familielink: bewaar de code op deze telefoon.
const codeInAdres = leesCode(location.hash.startsWith('#f=') ? location.hash : '')
if (codeInAdres) onthoud({ familiecode: codeInAdres })

function useNu(): Moment {
  const [nu, zet] = useState(nuKlok)
  useEffect(() => {
    const tik = () => zet((oud) => {
      const n = nuKlok()
      return n.datum === oud.datum && n.min === oud.min ? oud : n
    })
    tik()
    const t = setInterval(tik, 5000)
    document.addEventListener('visibilitychange', tik)
    return () => {
      clearInterval(t)
      document.removeEventListener('visibilitychange', tik)
    }
  }, [])
  return nu
}

function useOffline(): boolean {
  const [uit, zet] = useState(!navigator.onLine)
  useEffect(() => {
    const f = () => zet(!navigator.onLine)
    window.addEventListener('online', f)
    window.addEventListener('offline', f)
    return () => {
      window.removeEventListener('online', f)
      window.removeEventListener('offline', f)
    }
  }, [])
  return uit || (PROEF && proefStand().offline)
}

const MENU: { tab: 'boeken' | 'info' | 'caravan' | 'gastenboek'; naam: string; icoon: IcoonNaam }[] = [
  { tab: 'boeken', naam: 'Boeken', icoon: 'kalender' },
  { tab: 'info', naam: 'Info', icoon: 'boot' },
  { tab: 'caravan', naam: 'Caravan', icoon: 'caravan' },
  { tab: 'gastenboek', naam: 'Gastenboek', icoon: 'boek' },
]

export function App() {
  const route = useRoute()
  const nu = useNu()
  const offline = useOffline()
  const weer = useWeer()
  const toestel = useToestel()
  const [g, zetG] = useState<Gegevens | null>(null)
  const [deelt, zetDeelt] = useState<Boeking | null>(null)
  const [open, bekijk] = useState<string | null>(null)
  const [toast, zetToast] = useState<{ nr: number; tekst: string; ongedaan?: () => Promise<unknown> } | null>(null)
  const inhoud = useRef<HTMLElement>(null)
  const eerste = useRef(true)

  useEffect(() => opslag.volg(zetG), [])

  // Nieuw scherm: zet de lezer bij de titel. Niet bij het openen van de app.
  useEffect(() => {
    if (eerste.current) {
      eerste.current = false
      return
    }
    inhoud.current?.querySelector('h1')?.focus({ preventScroll: true })
  }, [route.scherm])

  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => zetToast(null), 10_000)
    return () => clearTimeout(t)
  }, [toast])

  const meld = useCallback<AppStand['meld']>((tekst, ongedaan) => zetToast({ nr: Date.now(), tekst, ongedaan }), [])
  const deel = useCallback((b: Boeking) => void deelMet(b, () => zetDeelt(b)), [])
  const bezet = useMemo(() => (g ? actieve(g.agenda, nu.datum) : []), [g, nu.datum])
  const stand = useMemo<AppStand | null>(
    () => g && { g, bezet, nu, opslag, offline, weer, meld, deel, bekijk },
    [g, bezet, nu, offline, weer, meld, deel],
  )
  if (!stand || !g) return <div className="app" />

  const briefjes = g.post.filter((p) => !p.afOp).length
  const tab = TAB[route.scherm]

  if (route.scherm === 'familiecode' || (!PROEF && !toestel.familiecode))
    return (
      <div className="app">
        <main ref={inhoud} style={{ display: 'contents' }}><Familiecode /></main>
      </div>
    )

  return (
    <AppContext.Provider value={stand}>
      <div className="app">
        {PROEF && <p className="strook"><span><strong>Proefversie</strong>, alles blijft op deze telefoon</span></p>}
        {offline && (
          <p className="strook offline" role="status">
            Je bent offline. Je ziet de laatst opgehaalde gegevens. Boeken kan weer zodra je verbinding hebt.
          </p>
        )}
        <main ref={inhoud} style={{ display: 'contents' }}>
          {route.scherm === 'boeken' && <Boeken />}
          {route.scherm === 'formulier' && <Formulier key={route.id ?? 'nieuw'} route={route} />}
          {route.scherm === 'geboekt' && <Geboekt id={route.id} />}
          {route.scherm === 'info' && <Info />}
          {route.scherm === 'caravan' && <Caravan />}
          {route.scherm === 'briefje' && <BriefjeSchrijven />}
          {route.scherm === 'lijstjes' && <LijstjesAanpassen />}
          {route.scherm === 'gastenboek' && <Gastenboek />}
          {route.scherm === 'foto' && <FotoToevoegen />}
        </main>
        <div role="status" style={{ flex: 'none' }}>
          {toast && (
            <div className="toast" key={toast.nr}>
              <span>{toast.tekst}</span>
              {toast.ongedaan && (
                <button
                  type="button"
                  onClick={() => {
                    const doe = toast.ongedaan!
                    zetToast(null)
                    doe().then(() => meld('Ongedaan gemaakt.'), (e) => meld(foutTekst(e)))
                  }}
                >
                  Ongedaan maken
                </button>
              )}
            </div>
          )}
        </div>
        <nav className="menu" aria-label="Hoofdmenu">
          {MENU.map((m) => (
            <button
              key={m.tab} type="button" aria-current={tab === m.tab ? 'page' : undefined}
              onClick={() => ga({ scherm: m.tab })}
            >
              <span className="plaatje">
                <Icoon naam={m.icoon} dik={tab === m.tab ? 2 : 1.8} />
                {m.tab === 'caravan' && briefjes > 0 && (
                  <span className="teller">{briefjes}<span className="alleen-lezer"> {briefjes === 1 ? 'briefje' : 'briefjes'}</span></span>
                )}
              </span>
              {m.naam}
            </button>
          ))}
        </nav>
        {open && <BoekingVenster key={open} id={open} sluit={() => bekijk(null)} />}
        {deelt && <DeelVenster b={deelt} sluit={() => zetDeelt(null)} />}
        {route.scherm !== 'formulier' && route.scherm !== 'geboekt' && !open && <Vertrekdag />}
      </div>
    </AppContext.Provider>
  )
}
