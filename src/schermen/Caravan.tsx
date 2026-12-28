import binnen from '../../fotos/caravan.jpg'
import { foutTekst, useApp } from '../appstand'
import { dm, verschil } from '../kern/datum'
import { BEWAAR_DAGEN } from '../kern/boekingen'
import { Icoon } from '../onderdelen/Icoon'
import { BRIEFJES, Terughalen } from '../onderdelen/Klein'
import { HeldGolf, Strand } from '../onderdelen/Tekeningen'
import { HONDEN, type Punt } from '../opslag/soorten'
import { onthoud, useToestel } from '../opslag/toestel'
import { ga } from '../route'

export function Caravan() {
  const { g, nu, opslag, meld } = useApp()
  const open = g.post.filter((p) => !p.afOp)
  const af = g.post.filter((p) => p.afOp && verschil(p.afOp, nu.datum) <= BEWAAR_DAGEN)

  const vink = (id: string, naarAf: boolean) =>
    opslag.vinkBriefje(id, naarAf).then(
      () =>
        naarAf
          ? meld('Mooi, dat is geregeld!', () => opslag.vinkBriefje(id, false))
          : meld('Het briefje ligt weer op het strand.'),
      (e) => meld(foutTekst(e)),
    )

  return (
    <div className="rol">
      <div className={`held binnen ${open.length ? 'met-strand' : ''}`}>
        <img src={binnen} alt="Door de open deuren kijk je de caravan in: een bank, twee stoelen en een lamp" />
        {open.length ? <Strand aantal={open.length} /> : <HeldGolf />}
        <h1 className="stand" tabIndex={-1}>De caravan</h1>
      </div>
      <div className="caravan">
        <section>
          <h2 className="kop2">Flessenpost</h2>
          <p className="onder">{open.length ? 'Van je voorgangers. Geregeld? Vink het lekker af.' : 'Laat een briefje achter voor wie na jou komt.'}</p>
          {open.map((p) => (
            <label className="briefje" key={p.id}>
              <span className="rondje"><Icoon naam={p.soort} maat={23} dik={1.8} /></span>
              <span className="tekst"><span className="sub">{BRIEFJES[p.soort]}, van {p.naam}</span>{p.tekst}</span>
              <input type="checkbox" checked={false} onChange={() => void vink(p.id, true)} />
            </label>
          ))}
          {!open.length && (
            <div className="leeg">
              <p><strong>Niks aangespoeld</strong></p>
              <p>Alles is geregeld! Is er iets op of stuk, of heb je een goede tip? Laat het even weten.</p>
            </div>
          )}
          <button type="button" className="knop rand" onClick={() => ga({ scherm: 'briefje' })}>Stop een briefje in een fles</button>
          <Terughalen
            titel="Afgevinkt"
            rijen={af.map((p) => ({
              id: p.id, tekst: p.tekst, sub: `${BRIEFJES[p.soort]}, afgevinkt op ${dm(p.afOp!)}`,
              zetTerug: () => void vink(p.id, false),
            }))}
          />
        </section>
        <Lijstje titel="Als je aankomt" punten={g.inhoud.aankomst} />
        <Lijstje titel="Als je weggaat" punten={g.inhoud.vertrek} />
        <section className="welniet">
          <div>
            <h2><Icoon naam="vink" maat={22} dik={2.6} />Wel</h2>
            {g.inhoud.wel.map((p) => <p key={p.id}>{p.tekst}</p>)}
            {!g.inhoud.wel.length && <p>Nog geen tips. Heb jij er een?</p>}
          </div>
          <div>
            <h2><Icoon naam="kruis" maat={22} dik={2.6} />Niet</h2>
            <p>{HONDEN}</p>
            {g.inhoud.niet.map((p) => <p key={p.id}>{p.tekst}</p>)}
          </div>
        </section>
        <button type="button" className="knop tekst" onClick={() => ga({ scherm: 'lijstjes' })}>Lijstjes aanpassen</button>
      </div>
    </div>
  )
}

/** Afvinklijstje. De vinkjes gelden alleen op deze telefoon. */
function Lijstje({ titel, punten }: { titel: string; punten: Punt[] }) {
  const { vinkjes } = useToestel()
  const ids = punten.map((p) => p.id)
  const n = ids.filter((id) => vinkjes.includes(id)).length
  return (
    <section className="lijstje">
      <div className="kopregel"><h2>{titel}</h2><span className="stand">{n} van {punten.length}</span></div>
      <div className="voortgang"><i style={{ width: `${punten.length ? (n / punten.length) * 100 : 0}%` }} /></div>
      {punten.map((p) => {
        const af = vinkjes.includes(p.id)
        return (
          <label key={p.id}>
            <input
              type="checkbox" checked={af}
              onChange={() => onthoud((t) => ({ vinkjes: af ? t.vinkjes.filter((v) => v !== p.id) : [...t.vinkjes, p.id] }))}
            />
            <span className={af ? 'af' : ''}>{p.tekst}</span>
          </label>
        )
      })}
      {n > 0 && (
        <button type="button" className="knop tekst" onClick={() => onthoud((t) => ({ vinkjes: t.vinkjes.filter((v) => !ids.includes(v)) }))}>
          Begin opnieuw
        </button>
      )}
    </section>
  )
}
