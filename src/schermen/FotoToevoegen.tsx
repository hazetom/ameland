import { useRef, useState } from 'react'
import { foutTekst, useApp } from '../appstand'
import { verklein } from '../kern/foto'
import { Icoon } from '../onderdelen/Icoon'
import { Fout, NaamVeld, Titelbalk } from '../onderdelen/Klein'
import { TEKST_MAX } from '../opslag/soorten'
import { onthoud, useToestel } from '../opslag/toestel'
import { ga } from '../route'

export function FotoToevoegen() {
  const { opslag, meld } = useApp()
  const toestel = useToestel()
  const maak = useRef<HTMLInputElement>(null), kies = useRef<HTMLInputElement>(null)
  const [foto, zetFoto] = useState<{ groot: string; klein: string } | null>(null)
  const [maat, zetMaat] = useState({ b: 4, h: 3 })
  const [zin, zetZin] = useState('')
  const [naam, zetNaam] = useState(toestel.naam)
  const [mist, zetMist] = useState<'foto' | 'zin' | 'naam' | null>(null)
  const [bezig, zetBezig] = useState<string | null>(null)
  const [fout, zetFout] = useState<string | null>(null)

  const neem = async (bestand?: File) => {
    if (!bestand) return
    zetFout(null)
    zetMist(null)
    zetBezig('De foto wordt kleiner gemaakt')
    try {
      zetFoto(await verklein(bestand))
    } catch {
      zetFout('Deze foto wil niet open. Probeer even een andere.')
    }
    zetBezig(null)
  }
  const klaar = async () => {
    const leeg = !foto ? 'foto' : !zin.trim() ? 'zin' : !naam.trim() ? 'naam' : null
    zetMist(leeg)
    if (leeg || !foto) return document.getElementById(leeg!)?.focus()
    zetBezig('Je foto gaat het boek in')
    try {
      await opslag.plaatsFoto({ ...foto, ...maat, zin, naam })
      onthoud({ naam: naam.trim() })
      ga({ scherm: 'gastenboek' }, true)
      meld('Leuk! Je foto staat in het gastenboek.')
    } catch (e) {
      zetFout(foutTekst(e))
      zetBezig(null)
    }
  }
  const invoer = (ref: typeof maak, camera: boolean) => (
    <input
      ref={ref} type="file" accept="image/*" hidden {...(camera ? { capture: 'environment' as const } : {})}
      onChange={(e) => {
        void neem(e.target.files?.[0])
        e.target.value = ''
      }}
    />
  )
  return (
    <>
      <Titelbalk titel="Jouw foto" naar="het gastenboek" terug={{ scherm: 'gastenboek' }} />
      <div className="rol">
        <form className="formulier" noValidate onSubmit={(e) => (e.preventDefault(), void klaar())}>
          <div>
            <h2>Welke foto?</h2>
            {foto && (
              <img
                className="voorbeeldfoto" src={foto.groot} alt="De foto die je hebt gekozen"
                onLoad={(e) => zetMaat({ b: e.currentTarget.naturalWidth, h: e.currentTarget.naturalHeight })}
              />
            )}
            <div className="keuzes">
              <button id="foto" type="button" className="knop rand" onClick={() => kies.current!.click()}>{foto ? 'Andere foto' : 'Kies een foto'}</button>
              <button type="button" className="knop rand" onClick={() => maak.current!.click()}><Icoon naam="camera" maat={22} dik={1.9} />Maak foto</button>
            </div>
            {invoer(kies, false)}
            {invoer(maak, true)}
            {mist === 'foto' && <Fout>Je bent de foto nog vergeten.</Fout>}
          </div>
          <div>
            <label className="vraag" htmlFor="zin">Schrijf er iets leuks bij</label>
            <input
              id="zin" className="invoer" type="text" value={zin} maxLength={TEKST_MAX} autoComplete="off" aria-invalid={mist === 'zin'}
              aria-describedby={mist === 'zin' ? 'zin-fout' : undefined} onChange={(e) => zetZin(e.target.value)}
            />
            {mist === 'zin' && <Fout id="zin-fout">Schrijf er nog even iets bij.</Fout>}
          </div>
          <NaamVeld vraag="Van wie is de foto?" naam={naam} zet={zetNaam} fout={mist === 'naam'} />
          <Fout>{fout}</Fout>
          <button type="submit" className="knop" disabled={!!bezig}>{bezig ?? 'Zet in het gastenboek'}</button>
        </form>
      </div>
    </>
  )
}
