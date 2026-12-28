import { useState } from 'react'
import { foutTekst, useApp } from '../appstand'
import { AgendaFout, isVrij, optieKan, optieTot, OPTIE_DAGEN, vertrekNa } from '../kern/boekingen'
import { type Datum, dm, grootste, kleinste, label, nachten, plus, verschil } from '../kern/datum'
import { SEIZOEN } from '../kern/gegevens'
import { DagKiezer } from '../onderdelen/DagKiezer'
import { Icoon } from '../onderdelen/Icoon'
import { NaamVeld, Titelbalk } from '../onderdelen/Klein'
import { Fles } from '../onderdelen/Tekeningen'
import { onthoud, useToestel } from '../opslag/toestel'
import { ga, type Route } from '../route'
import { wisKeuze } from './Boeken'

const POST_MAX = 4

export function Formulier({ route }: { route: Extract<Route, { scherm: 'formulier' }> }) {
  const { g, bezet, nu, opslag, meld } = useApp()
  const toestel = useToestel()
  const oud = route.id ? g.agenda.boekingen.find((b) => b.id === route.id) : undefined
  const [naam, zetNaam] = useState(oud?.naam ?? toestel.naam)
  const [van, zetVan] = useState(route.van)
  const [tot, zetTot] = useState(route.tot)
  const [wilOptie, zetOptie] = useState(oud?.soort === 'optie')
  const [naamFout, zetNaamFout] = useState(false)
  const [fout, zetFout] = useState<unknown>(null)
  const [bezig, zetBezig] = useState(false)
  /** Welke dag je in het kalendertje kiest, en in welke maand dat opent. */
  const [kiest, zetKiest] = useState<{ dag: 'van' | 'tot'; maand: string } | null>(null)

  const magOptie = optieKan(van, nu.datum)
  const optie = wilOptie && magOptie
  const anderen = bezet.filter((b) => b.id !== route.id)
  // Wie er al is, houdt zijn aankomstdag en past alleen het vertrek nog aan.
  const isBinnen = !!oud && oud.van < nu.datum
  const vanaf = kleinste(SEIZOEN.van, oud?.van ?? SEIZOEN.van)
  const past = (a: Datum, b: Datum) => isVrij(anderen, isBinnen ? nu.datum : a, b, nu.datum, vanaf) && b > a
  const kan = {
    minVan: !isBinnen && past(plus(van, -1), tot),
    plusVan: !isBinnen && plus(van, 1) < tot,
    minTot: plus(tot, -1) > van && (!isBinnen || plus(tot, -1) > nu.datum),
    plusTot: past(van, plus(tot, 1)),
  }
  const volgende = anderen.find((b) => b.van > van)
  const einde = optieTot(van, oud?.optieSinds ?? nu.datum)
  const post = g.post.filter((p) => !p.afOp)

  const klaar = async () => {
    if (!naam.trim()) {
      zetNaamFout(true)
      document.getElementById('naam')?.focus()
      return
    }
    zetBezig(true)
    zetFout(null)
    const n = { van, tot, naam, soort: optie ? 'optie' : 'definitief' } as const
    try {
      if (oud) {
        await opslag.wijzigBoeking(oud.id, n)
        wisKeuze(van.slice(0, 7))
        ga({ scherm: 'boeken' })
        meld('Gelukt, de boeking is aangepast.', () => opslag.zetBoekingTerug(oud))
      } else {
        const b = await opslag.boek(n)
        onthoud((t) => ({ naam: naam.trim(), mijn: [...t.mijn, b.id], infoKeuze: b.id }))
        wisKeuze(van.slice(0, 7))
        ga({ scherm: 'geboekt', id: b.id }, true)
      }
    } catch (e) {
      zetFout(e)
      zetBezig(false)
    }
  }

  const Stap = ({ doe, mag, tekst, icoon }: { doe: () => void; mag: boolean; tekst: string; icoon: 'min' | 'plus' }) => (
    <button type="button" aria-label={tekst} aria-disabled={!mag} onClick={() => mag && doe()}>
      <Icoon naam={icoon} maat={20} dik={2.4} />
    </button>
  )

  const Dag = ({ soort, vast }: { soort: 'van' | 'tot'; vast?: boolean }) => {
    const d = soort === 'van' ? van : tot, naam = soort === 'van' ? 'Aankomst' : 'Vertrek'
    return (
      <span className="dagtekst">
        <span className="alleen-lezer" aria-live="polite">{naam} {label(d)}</span>
        {vast ? (
          <span aria-hidden="true"><span className="sub">{naam}</span><strong>{label(d)}</strong></span>
        ) : (
          <button type="button" aria-label={`${naam} ${label(d)}, andere dag kiezen`} onClick={() => zetKiest({ dag: soort, maand: d.slice(0, 7) })}>
            <span className="sub">{naam}</span><strong>{label(d)}</strong>
          </button>
        )}
      </span>
    )
  }

  return (
    <>
      <Titelbalk titel={oud ? 'Boeking aanpassen' : 'Jullie boeking'} naar="de kalender" terug={{ scherm: 'boeken' }} />
      <div className="rol">
        <form
          className="formulier" noValidate
          onSubmit={(e) => {
            e.preventDefault()
            void klaar()
          }}
        >
          <NaamVeld
            vraag="Wie gaan er?" naam={naam} fout={naamFout}
            zet={(n) => {
              zetNaam(n)
              zetNaamFout(false)
            }}
          />
          <div>
            <h2>Wanneer?</h2>
            <div className="wanneer-vak">
              <span className="zee"><Icoon naam="boot" maat={26} dik={1.9} /></span>
              {Dag({ soort: 'van', vast: isBinnen })}
              <span className="stappers">
                {Stap({ doe: () => zetVan(plus(van, -1)), mag: kan.minVan, tekst: 'Een dag eerder aankomen', icoon: 'min' })}
                {Stap({ doe: () => zetVan(plus(van, 1)), mag: kan.plusVan, tekst: 'Een dag later aankomen', icoon: 'plus' })}
              </span>
              <span className="stippels" /><span className="nachten">{nachten(verschil(van, tot))}</span><span />
              <span className="zee"><Icoon naam="caravan" maat={26} dik={1.9} /></span>
              {Dag({ soort: 'tot' })}
              <span className="stappers">
                {Stap({ doe: () => zetTot(plus(tot, -1)), mag: kan.minTot, tekst: 'Een dag eerder vertrekken', icoon: 'min' })}
                {Stap({ doe: () => zetTot(plus(tot, 1)), mag: kan.plusTot, tekst: 'Een dag later vertrekken', icoon: 'plus' })}
              </span>
            </div>
          </div>
          <div>
            <h2>Weet je het al zeker?</h2>
            <div className="keuzes">
              <button type="button" className="keus" aria-pressed={!optie} onClick={() => zetOptie(false)}>
                <span className="zee"><Icoon naam="vink" dik={2.4} /></span>
                <strong>Definitief</strong>
                <span className="sub">Wij komen zeker!</span>
              </button>
              <button type="button" className="keus" aria-pressed={optie} disabled={!magOptie} onClick={() => zetOptie(true)}>
                <span className="zee"><Icoon naam="klok" /></span>
                <strong>Optie</strong>
                <span className="sub">{magOptie ? 'Nog even overleggen' : 'Kan niet als je vandaag al komt'}</span>
              </button>
            </div>
            {optie && (
              <p role="note" className="let-op" style={{ marginTop: 10 }}>
                <strong>Let op.</strong>{' '}
                {einde === plus(van, -1)
                  ? `Je optie verdwijnt vanzelf op ${dm(einde)}, de dag voor aankomst. Weet je het zeker? Maak hem dan definitief.`
                  : `Je optie blijft ${OPTIE_DAGEN} dagen staan en verdwijnt vanzelf op ${dm(einde)}. Weet je het zeker? Maak hem dan definitief.`}
              </p>
            )}
          </div>
          {post.length > 0 && (
            <div className="zandkaart">
              <div>
                <strong>Flessenpost voor jullie</strong>
                <svg width="62" height="27" viewBox="0 0 64 28" fill="none" aria-hidden="true">
                  <Fles vulling="#FFFFFF" rand={1.6} etiket={1.2} />
                </svg>
              </div>
              <ul>
                {post.slice(0, POST_MAX).map((p) => (
                  <li key={p.id}><span className="zee"><Icoon naam={p.soort} maat={20} dik={1.9} /></span>{p.tekst}</li>
                ))}
                {post.length > POST_MAX && <li>En nog {post.length - POST_MAX} bij Caravan.</li>}
              </ul>
            </div>
          )}
          {fout !== null && (
            <div className="let-op" role="alert">
              <strong>Dat lukte niet.</strong> {foutTekst(fout)}
              {fout instanceof AgendaFout && fout.soort !== 'offline' && (
                <button type="button" className="knop rand" onClick={() => ga({ scherm: 'boeken' })}>Naar de kalender</button>
              )}
            </div>
          )}
          <button type="submit" className="knop" disabled={bezig}>
            {oud ? 'Bewaar' : optie ? 'Zet in optie' : 'Boek definitief'}
          </button>
        </form>
      </div>
      {kiest?.dag === 'van' && (
        <DagKiezer
          key="van" titel="Wanneer kom je?" begin={kiest.maand} vanaf={grootste(vanaf, nu.datum)} bezet={anderen} van={van}
          mag={(d) => past(d, plus(d, 1))} klaar="Laat maar zo" sluit={() => zetKiest(null)}
          kies={(d) => {
            zetVan(d)
            zetTot(vertrekNa(anderen, d, { van, tot }, nu.datum, vanaf))
            zetKiest({ dag: 'tot', maand: d.slice(0, 7) })
          }}
        />
      )}
      {kiest?.dag === 'tot' && (
        <DagKiezer
          key="tot" titel="En wanneer ga je weer?" begin={kiest.maand} vanaf={grootste(van, nu.datum)} bezet={anderen} van={van} tot={tot}
          mag={(d) => d > van && past(van, d)} klaar={`Klaar, ${nachten(verschil(van, tot))}`} sluit={() => zetKiest(null)}
          uitleg={`Je komt ${label(van)}. ${volgende ? `Uiterlijk ${label(volgende.van)} weer weg, dan komt ${volgende.naam}.` : ''}`}
          kies={(d) => {
            zetTot(d)
            zetKiest(null)
          }}
        />
      )}
    </>
  )
}
