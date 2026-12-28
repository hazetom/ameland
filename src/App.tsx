import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AppContext, type AppStand, foutTekst, useWeer } from './appstand'
import { PROEF } from './instellingen'
import { actieve, type Boeking } from './kern/boekingen'
import { type Moment, moment } from './kern/datum'
import { leesCode } from './kern/familiecode'
import { bewaarCodeInAdres } from './iphone'
import { Icoon, type IcoonNaam } from './onderdelen/Icoon'
import { browserKluis } from './opslag/browserkluis'
import { proefOpslag } from './opslag/proef'
import { proefNu, proefStand } from './opslag/proefstand'
import type { Gegevens, Opslag, VolgFout } from './opslag/soorten'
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
import { Wachten } from './schermen/Wachten'

const nuKlok = (): Moment => moment(PROEF ? proefNu() : new Date())
const vandaag = () => nuKlok().datum
const PROEFOPSLAG = PROEF
  ? proefOpslag(browserKluis, {
      vandaag,
      offline: () => proefStand().offline || !navigator.onLine,
      anderWasEerder: () => proefStand().anderWasEerder,
    })
  : null

/** Maakt verbinding met de gedeelde opslag en houdt de gegevens bij. */
function useGegevens(code: string | null, poging: number) {
  const [stand, zet] = useState<{ opslag: Opslag; g: Gegevens } | null>(null)
  const [fout, zetFout] = useState<VolgFout | null>(null)
  useEffect(() => {
    zet(null)
    zetFout(null)
    let stop = () => {}
    let weg = false
    const start = (opslag: Opslag) => {
      if (weg) return
      stop = opslag.volg((g) => (zetFout(null), zet({ opslag, g })), zetFout)
    }
    if (PROEFOPSLAG) start(PROEFOPSLAG)
    // Los uitgeschreven, zodat het losse bestand dit deel niet meekrijgt.
    else if (code && import.meta.env.MODE !== 'deel')
      import('./opslag/verbinding').then(
        (m) => start(m.verbind(code, { vandaag, offline: () => !navigator.onLine })),
        () => !weg && zetFout('storing'),
      )
    return () => {
      weg = true
      stop()
    }
  }, [code, poging])
  return { stand, fout }
}

// Binnengekomen met de familielink: bewaar de code op deze telefoon.
const codeInAdres = leesCode(location.hash.startsWith('#f=') ? location.hash : '')
if (codeInAdres && !PROEF) onthoud({ familiecode: codeInAdres })
// Tik je de familielink aan terwijl de app al open is, dan laadt de browser niet opnieuw.
if (!PROEF)
  window.addEventListener('hashchange', () => {
    const code = leesCode(location.hash.startsWith('#f=') ? location.hash : '')
    if (code) onthoud({ familiecode: code })
  })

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
  const [poging, zetPoging] = useState(0)
  const { stand: bron, fout } = useGegevens(toestel.familiecode, poging)
  const g = bron?.g, opslag = bron?.opslag
  const [deelt, zetDeelt] = useState<Boeking | null>(null)
  const [open, bekijk] = useState<string | null>(null)
  const [toast, zetToast] = useState<{ nr: number; tekst: string; ongedaan?: () => Promise<unknown> } | null>(null)
  const inhoud = useRef<HTMLElement>(null)
  const eerste = useRef(true)

  useEffect(() => bewaarCodeInAdres(PROEF ? null : toestel.familiecode), [toestel.familiecode])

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
    () => (g && opslag ? { g, bezet, nu, opslag, offline, weer, meld, deel, bekijk } : null),
    [g, bezet, nu, opslag, offline, weer, meld, deel],
  )
  const opnieuw = () => zetPoging((n) => n + 1)

  if (route.scherm === 'familiecode' || (!PROEF && (!toestel.familiecode || fout === 'code')))
    return (
      <div className="app">
        <main ref={inhoud} style={{ display: 'contents' }}><Familiecode key={fout} geweigerd={fout === 'code'} bij={opnieuw} /></main>
      </div>
    )
  if (!stand || !g) return <div className="app"><Wachten offline={offline} storing={fout === 'storing'} opnieuw={opnieuw} /></div>

  const briefjes = g.post.filter((p) => !p.afOp).length
  const tab = TAB[route.scherm]

  return (
    <AppContext.Provider value={stand}>
      <div className="app">
        {PROEF && <p className="strook"><span><strong>Proefversie</strong>, alles blijft op deze telefoon</span></p>}
        {offline && (
          <p className="strook offline" role="status">
            Je bent even offline. Je ziet hoe het er de laatste keer voor stond. Boeken kan weer zodra je internet hebt.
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
                    doe().then(() => meld('Teruggedraaid, niks aan de hand.'), (e) => meld(foutTekst(e)))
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
