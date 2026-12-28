import { useState } from 'react'
import { type AppStand, useApp } from '../appstand'
import { type Boeking } from '../kern/boekingen'
import {
  afvaarten, isBekend, isOnzeker, overTekst, plekVanBoot, type Richting, VERTREKOVERZICHT, volgendeBoot,
} from '../kern/boten'
import { dag, dagen as dagenTekst, type Datum, dm, klok, label, metJaar, periodeMetDag, plus, verschil, voluit, wd } from '../kern/datum'
import { AGENDA_LINK, OPENINGSTIJDEN_NAGEKEKEN, JAAR } from '../kern/gegevens'
import { golf, STATION, tijdenVan, volgende } from '../kern/getij'
import { evenementen, OPENINGSTIJDEN_ZEKER, openNu } from '../kern/seizoen'
import { zon, zonDeel } from '../kern/zon'
import { Icoon, type IcoonNaam } from '../onderdelen/Icoon'
import { Boot, Tafereel } from '../onderdelen/Tekeningen'
import { Venster } from '../onderdelen/Venster'
import { onthoud, useToestel } from '../opslag/toestel'
import { ga } from '../route'

const ZAAK_ICOON: Record<string, IcoonNaam> = { 'Supermarkt op de camping': 'winkel', 'Fietsverhuur Kiewiet': 'fiets', Receptie: 'caravan' }
/** Vanaf deze dag is de verwachting minder zeker. */
const ONZEKER_VANAF = 7

// Blijft staan als je even naar een ander scherm gaat.
let vorigeModus: { modus: 'nu' | 'mijn'; keuze: string | null } = { modus: 'nu', keuze: null }

export function Info() {
  const { bezet, nu } = useApp()
  const { infoKeuze } = useToestel()
  const komend = bezet.filter((b) => b.tot >= nu.datum)
  const mijn = komend.find((b) => b.id === infoKeuze)
  // Een nieuwe keuze (net geboekt, of via Bekijk info) opent meteen die boeking.
  const [mijnAan, zetMijnAan] = useState(() => (vorigeModus.keuze !== infoKeuze ? !!mijn : vorigeModus.modus === 'mijn'))
  const [kiezen, zetKiezen] = useState(false)
  const isMijn = mijnAan && !!mijn
  vorigeModus = { modus: isMijn ? 'mijn' : 'nu', keuze: infoKeuze }

  const schakel = (
    <div className="seg lucht">
      <button type="button" aria-pressed={!isMijn} onClick={() => zetMijnAan(false)}>Nu</button>
      <button
        type="button" aria-pressed={isMijn}
        onClick={() => (mijn && !isMijn ? zetMijnAan(true) : zetKiezen(true))}
      >
        Voor jouw boeking
      </button>
    </div>
  )
  return (
    <div className="rol" key={isMijn ? 'mijn' : 'nu'}>
      {isMijn ? <VoorBoeking key={mijn.id} b={mijn} schakel={schakel} anders={() => zetKiezen(true)} /> : <InfoNu schakel={schakel} />}
      {kiezen && (
        <Venster titel="Welke boeking is van jou?" klasse="kieslijst" sluit={() => zetKiezen(false)}>
          {komend.map((b) => (
            <button
              key={b.id} type="button" className="keuzerij"
              onClick={() => {
                onthoud({ infoKeuze: b.id })
                zetMijnAan(true)
                zetKiezen(false)
              }}
            >
              <span>
                <strong>{b.naam}{b.soort === 'optie' && ', optie'}</strong>
                <span className="sub">{periodeMetDag(b.van, b.tot)}</span>
              </span>
              <span className="rood"><Icoon naam="rechts" maat={22} dik={2.4} /></span>
            </button>
          ))}
          {komend.length === 0 && (
            <div className="leeg" style={{ marginBottom: 8 }}>
              <p>Er staan nog geen boekingen in de agenda.</p>
              <button type="button" className="knop rand" onClick={() => ga({ scherm: 'boeken' })}>Naar de kalender</button>
            </div>
          )}
        </Venster>
      )}
    </div>
  )
}

const GeenWeer = ({ weer }: Pick<AppStand, 'weer'>) => (
  <div className="leeg" role="status">
    {weer.mislukt ? (
      <>
        <p>Het weer is nu niet op te halen. Boten en getij kloppen gewoon.</p>
        <button type="button" className="knop rand" onClick={weer.opnieuw}>Probeer opnieuw</button>
      </>
    ) : (
      <p>Het weer wordt opgehaald.</p>
    )}
  </div>
)

function InfoNu({ schakel }: { schakel: React.ReactNode }) {
  const { nu, weer: w } = useApp()
  const { datum, min } = nu
  const { weer } = w
  const dagen = weer?.dagen.filter((d) => d.datum >= datum) ?? []
  const stand = openNu(nu)
  return (
    <>
      <Tafereel
        hoogte={318} water={236} golven={[270, 296]} zonDeel={zonDeel(datum, min)}
        bootX={64 + 222 * plekVanBoot(nu)}
      >
        {schakel}
        <div className="weertekst">
          <div>
            <h1 className="kop1" tabIndex={-1}>{voluit(datum)}</h1>
            <p>{weer ? `${weer.nu.tekst}, windkracht ${weer.nu.wind}` : w.mislukt ? 'Weer nu niet beschikbaar' : 'Weer wordt opgehaald'}</p>
          </div>
          {weer && <strong>{weer.nu.temp}°</strong>}
        </div>
      </Tafereel>
      <div className="info">
        <section className="kaarten">
          <h2 className="kop2">Volgende boot</h2>
          <Bootkaart richting="naarAmeland" titel="Naar Ameland" />
          <Bootkaart richting="naarHolwert" titel="Naar Holwert" />
          <p className="bron" style={{ margin: 0 }}>
            {(isOnzeker(datum) || isOnzeker(plus(datum, 1))) && 'Rond deze feestdag kunnen de tijden anders zijn. '}
            <a href={VERTREKOVERZICHT} target="_blank" rel="noopener">Actuele vertrektijden bij Wagenborg</a>
          </p>
        </section>
        <section>
          <h2 className="kop2">Eb, vloed en zon</h2>
          <GetijNu />
        </section>
        <section>
          <h2 className="kop2">Het weer, 16 dagen vooruit</h2>
          {dagen.length ? (
            <div className="rij-rol" tabIndex={0} role="group" aria-label="Het weer per dag">
              {dagen.map((d, i) => (
                <div key={d.datum} className={`weerdag ${d.datum === datum ? 'nu' : ''} ${verschil(datum, d.datum) >= ONZEKER_VANAF ? 'ver' : ''}`}>
                  <span>{d.datum === datum ? 'nu' : `${wd(d.datum)} ${dag(d.datum)}`}</span>
                  <Icoon naam={i === 0 && d.datum === datum ? weer!.nu.soort : d.soort} maat={28} dik={1.7} />
                  <span className="alleen-lezer">{WEERWOORD[d.soort]}</span>
                  <strong>{d.datum === datum ? weer!.nu.temp : d.hoog}°</strong>
                  <span>{d.laag}°</span>
                </div>
              ))}
            </div>
          ) : (
            <GeenWeer weer={w} />
          )}
          <WeerBron weer={w} />
        </section>
        <section>
          <h2 className="kop2">Open op de camping</h2>
          <ul className="open">
            {stand.map((z) => (
              <li key={z.naam}>
                <span className="zee"><Icoon naam={ZAAK_ICOON[z.naam] ?? 'winkel'} maat={26} dik={1.8} /></span>
                <strong>{z.naam}</strong>
                <span className={`tot ${z.open ? 'ja' : ''}`}>{z.tekst}</span>
                <span className="uren" aria-hidden="true">
                  {z.blokken.map(([a, b]) => <i key={a} style={{ left: `${(a / 1440) * 100}%`, width: `${((b - a) / 1440) * 100}%` }} />)}
                  <b style={{ left: `${(min / 1440) * 100}%` }} />
                </span>
              </li>
            ))}
          </ul>
          <p className="bron" style={{ marginTop: 14 }}>
            Tijden nagekeken op {metJaar(OPENINGSTIJDEN_NAGEKEKEN)}.
            {!OPENINGSTIJDEN_ZEKER && ` Voor ${JAAR} staan ze nog niet vast.`}
          </p>
          <p className="bron">
            In Nes zit ook een Jumbo. <a href="https://www.openingstijden.nl/Jumbo/Nes/Hoge-Eggenweg-6/" target="_blank" rel="noopener">Bekijk de tijden van de Jumbo</a>
          </p>
        </section>
        {evenementen(datum).map((e) => (
          <section className="evenement" key={e.naam}>
            <span className="zee"><Icoon naam="feest" maat={28} dik={1.8} /></span>
            <div>
              <h2>{e.naam}</h2>
              <p>{e.tekst}. <a href={AGENDA_LINK} target="_blank" rel="noopener">Bekijk de agenda</a></p>
            </div>
          </section>
        ))}
      </div>
    </>
  )
}

const WEERWOORD = { zon: 'zon', half: 'half bewolkt', wolk: 'bewolkt', regen: 'regen' }

const WeerBron = ({ weer: { weer, mislukt } }: Pick<AppStand, 'weer'>) => {
  const { nu } = useApp()
  const oud = weer && mislukt ? new Date(weer.opgehaald) : null
  return (
    <p className="bron">
      Weer: <a href="https://open-meteo.com" target="_blank" rel="noopener">Open-Meteo.com</a>
      {oud && `. Dit is de laatst opgehaalde stand, van ${oud.toLocaleString('nl-NL', { day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' })}`}
      {weer && weer.dagen.every((d) => d.datum < nu.datum) && '. Deze stand is te oud om te tonen'}
    </p>
  )
}

function Bootkaart({ richting, titel }: { richting: Richting; titel: string }) {
  const { nu } = useApp()
  const b = volgendeBoot(nu, richting)
  if (!b)
    return (
      <div className="bootkaart">
        <h3>{titel}</h3>
        <p>Voor vandaag kennen we de tijden niet. Kijk hieronder bij Wagenborg.</p>
      </div>
    )
  const eind = 2 + 210 * Math.min(1, Math.max(0, b.voortgang))
  return (
    <div className="bootkaart">
      <div className="kopregel"><h3>{titel}</h3><span className="over">{overTekst(b, nu.datum)}</span></div>
      <div className="vaart">
        <span><span className="alleen-lezer">vorige boot </span>{klok(b.vorige)}</span>
        <svg width="214" height="34" viewBox="0 0 214 34" aria-hidden="true">
          <path d="M2 28H212" stroke="#A9C3CB" strokeWidth="3" strokeLinecap="round" />
          <path d={`M2 28H${eind}`} stroke="#2D6476" strokeWidth="3" strokeLinecap="round" />
          <Boot x={Math.max(0, eind - 30.3)} y={7} schaal={0.8} />
        </svg>
        <strong><span className="alleen-lezer">volgende boot </span>{klok(b.tijd)}</strong>
      </div>
      <div className="tijden">
        <span className="sub">Daarna</span>
        {b.daarna.map((t) => <span className="tijd" key={t}>{klok(t)}</span>)}
        {!b.daarna.length && <span className="sub breed">dit is de laatste die dag</span>}
      </div>
      <div className="tijden">
        <span className="sub">Sneldienst</span>
        {b.sneldienst.map((t) => <span className="tijd snel" key={t}>{klok(t)}</span>)}
        {!b.sneldienst.length && <span className="sub breed">{b.sneldienstVaart ? 'vandaag niet meer' : 'vaart die dag niet'}</span>}
      </div>
    </div>
  )
}

function GetijNu() {
  const { nu: { datum, min } } = useApp()
  const z = zon(datum)
  const v = golf(datum, 358, 118, 27, 91)
  const eb = volgende(datum, min, 'eb'), vloed = volgende(datum, min, 'vloed')
  if (!v || !eb || !vloed)
    return <div className="leeg"><p>Eb en vloed staan er alleen in tijdens het seizoen. De zon gaat vandaag om {klok(z.onder)} onder.</p></div>
  const punten = [{ naam: 'Eb', s: eb }, { naam: 'Vloed', s: vloed }].sort((a, b) => a.s.min - b.s.min)
  const lab = (naam: string, m: number) => (m >= 1440 ? `${naam} morgen` : naam)
  return (
    <>
      <div className="golfvak">
        <svg width="358" height="118" viewBox="0 0 358 118" aria-hidden="true">
          <circle cx={v.x(z.onder)} cy="24" r="9" fill="#E5A93C" />
          <path d={v.vlak} fill="#8DBAC6" />
          <path d={v.lijn} fill="none" stroke="#2D6476" strokeWidth="2.500" />
          <line x1={v.x(min)} y1="6" x2={v.x(min)} y2="118" stroke="#B02A24" strokeWidth="2" />
          <circle cx={v.x(min)} cy={v.y(min)} r="6" fill="#B02A24" stroke="#FFFFFF" strokeWidth="2" />
          {eb.min < 1440 && <circle cx={v.x(eb.min)} cy={v.y(eb.min)} r="5" fill="#FFFFFF" stroke="#2D6476" strokeWidth="2.500" />}
          {vloed.min < 1440 && <circle cx={v.x(vloed.min)} cy={v.y(vloed.min)} r="5" fill="#2D6476" />}
        </svg>
        <div className="drie">
          {punten.map((p) => <span key={p.naam}>{lab(p.naam, p.s.min)}<strong>{klok(p.s.min)}</strong></span>)}
          <span>Zon onder<strong>{klok(z.onder)}</strong></span>
        </div>
      </div>
      <GetijBron />
    </>
  )
}
const GetijBron = () => <p className="bron">Getij: Rijkswaterstaat, station {STATION}</p>

const nogTekst = (b: Boeking, vandaag: Datum): string => {
  const n = verschil(vandaag, b.van)
  if (n > 1) return `over ${dagenTekst(n)}`
  if (n === 1) return 'morgen'
  if (n === 0) return 'vandaag'
  return b.tot === vandaag ? 'vandaag naar huis' : 'jullie zijn er nu'
}

function VoorBoeking({ b, schakel, anders }: { b: Boeking; schakel: React.ReactNode; anders: () => void }) {
  const { nu, weer: w } = useApp()
  const dagen = Array.from({ length: verschil(b.van, b.tot) + 1 }, (_, i) => plus(b.van, i))
  const [gekozen, kies] = useState<Datum>(nu.datum > b.van ? nu.datum : b.van)
  const d = dagen.includes(gekozen) ? gekozen : b.van
  const weerOp = (x: Datum) => w.weer?.dagen.find((q) => q.datum === x)
  const v = golf(d, 358, 92, 9.2, 82.8)
  const nu2 = weerOp(d)
  const teVer = verschil(nu.datum, d) > 15
  return (
    <>
      <Tafereel hoogte={236} water={176} golven={[201, 214]} bootX={186} zon={{ x: 306, y: 110 }}>
        {schakel}
        <div className="mijnkop naast-zon">
          <h1 className="kop1" style={{ fontSize: 24 }} tabIndex={-1}>{b.naam}</h1>
          <p>{periodeMetDag(b.van, b.tot)}, {nogTekst(b, nu.datum)}</p>
        </div>
      </Tafereel>
      <div className="info mijn">
        <section>
          <h2 className="kop2">Dag voor dag</h2>
          <div className="rij-rol dagrij">
            {dagen.map((x) => {
              const q = weerOp(x)
              return (
                <button
                  key={x} type="button" aria-pressed={x === d} onClick={() => kies(x)}
                  className={`dagknop ${q && verschil(nu.datum, x) >= ONZEKER_VANAF ? 'ver' : ''}`}
                >
                  <span>{wd(x)} {dag(x)}</span>
                  {q ? <Icoon naam={q.soort} maat={28} dik={1.7} /> : <span className="geen"><Icoon naam="klok" maat={22} dik={1.8} /></span>}
                  {q && <span className="alleen-lezer">{WEERWOORD[q.soort]}</span>}
                  <strong>{q ? `${q.hoog}°` : ''}</strong>
                </button>
              )
            })}
          </div>
          <div className="golfvak">
            <div className="dagkop">
              <strong>{label(d)}</strong>
              <span>
                {nu2 ? `${nu2.hoog}° en 's nachts ${nu2.laag}°` : teVer ? 'Weer volgt 16 dagen vooraf' : d < nu.datum ? 'Al geweest' : 'Weer niet beschikbaar'}
              </span>
            </div>
            {v && (
              <svg width="358" height="92" viewBox="0 0 358 92" aria-hidden="true">
                <path d={v.vlak} fill="#8DBAC6" />
                <path d={v.lijn} fill="none" stroke="#2D6476" strokeWidth="2.500" />
              </svg>
            )}
            <div className="drie dag-uit">
              <span>Vloed<strong>{tijdenVan(d, 'vloed')}</strong></span>
              <span>Eb<strong>{tijdenVan(d, 'eb')}</strong></span>
              <span>Zon onder<strong>{klok(zon(d).onder)}</strong></span>
            </div>
          </div>
          <GetijBron />
          <WeerBron weer={w} />
          {w.mislukt && !w.weer && <div style={{ marginTop: 10 }}><GeenWeer weer={w} /></div>}
        </section>
        <section className="kaarten">
          <h2 className="kop2">Jullie boten</h2>
          <Reisdag titel={`Heen, ${label(b.van)} vanaf Holwert`} datum={b.van} richting="naarAmeland" />
          <Reisdag titel={`Terug, ${label(b.tot)} vanaf Ameland`} datum={b.tot} richting="naarHolwert" />
          <a className="knop rand" href="https://www.wpd.nl" target="_blank" rel="noopener" style={{ fontSize: 16, color: 'var(--zee)' }}>
            Reserveer bij Wagenborg
          </a>
          <button type="button" className="knop tekst" onClick={anders}>Kies een andere boeking</button>
        </section>
      </div>
    </>
  )
}

function Reisdag({ titel, datum, richting }: { titel: string; datum: Datum; richting: Richting }) {
  const snel = afvaarten(datum, richting, 'sneldienst')
  return (
    <div className="bootkaart reisdag">
      <h3>{titel}</h3>
      {!isBekend(datum) && <p>Voor deze dag zijn de tijden nog niet bekend.</p>}
      <div className="tijden">
        {afvaarten(datum, richting, 'boot').map((t) => <span className="tijd" key={t}>{klok(t)}</span>)}
      </div>
      <p className="sub">Sneldienst{!snel.length && ' vaart die dag niet'}</p>
      {snel.length > 0 && (
        <div className="tijden">{snel.map((t) => <span className="tijd snel" key={t}>{klok(t)}</span>)}</div>
      )}
      {isOnzeker(datum) && <p className="sub">Op {dm(datum)} kan de feestdagregeling gelden. Kijk het na bij Wagenborg.</p>}
    </div>
  )
}
