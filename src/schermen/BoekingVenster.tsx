import { useState } from 'react'
import { foutTekst, useApp } from '../appstand'
import { type Boeking, optieKan, vervaltOp } from '../kern/boekingen'
import { dm, nachten, periode, periodeMetDag, verschil } from '../kern/datum'
import { Fout } from '../onderdelen/Klein'
import { Venster } from '../onderdelen/Venster'
import { onthoud } from '../opslag/toestel'
import { ga } from '../route'
import { nogGeldig } from './Boeken'

export function BoekingVenster({ id, sluit }: { id: string; sluit: () => void }) {
  const { bezet, nu, opslag, meld, deel } = useApp()
  const [vraag, zetVraag] = useState<'aanpassen' | 'verwijderen' | null>(null)
  const [fout, zetFout] = useState<string | null>(null)
  const b = bezet.find((q) => q.id === id)

  if (!b)
    return (
      <Venster titel="Deze boeking is er niet meer" sluit={sluit}>
        <p>Iemand heeft hem net verwijderd, of de optie is verlopen. De dagen zijn weer vrij, dus wie weet iets voor jou?</p>
        <div className="stapel"><button type="button" className="knop rand" onClick={sluit}>Naar de kalender</button></div>
      </Venster>
    )

  const wijzig = (doe: () => Promise<unknown>, tekst: string, oud: Boeking) =>
    doe().then(
      () => {
        sluit()
        meld(tekst, () => opslag.zetBoekingTerug(oud))
      },
      (e) => zetFout(foutTekst(e)),
    )

  if (vraag)
    return (
      <Venster titel={`Wil je deze boeking ${vraag}?`} sluit={sluit}>
        <p>Dit is de boeking van {b.naam}, {periode(b.van, b.tot)}.</p>
        <Fout>{fout}</Fout>
        <div className="stapel">
          <button
            type="button" className="knop"
            onClick={() => {
              if (vraag === 'aanpassen') {
                sluit()
                ga({ scherm: 'formulier', van: b.van, tot: b.tot, id: b.id })
              } else void wijzig(() => opslag.verwijderBoeking(b.id), 'De boeking is verwijderd. De dagen zijn weer vrij.', b)
            }}
          >
            Ja, {vraag}
          </button>
          <button type="button" className="knop rand" onClick={() => zetVraag(null)}>Nee, laat staan</button>
        </div>
      </Venster>
    )

  const einde = vervaltOp(b)
  const voorbij = b.tot <= nu.datum
  return (
    <Venster titel={b.naam} sluit={sluit}>
      <p>{periodeMetDag(b.van, b.tot)}, {nachten(verschil(b.van, b.tot))}</p>
      {einde && (
        <p className="let-op" style={{ marginTop: 10 }}>
          <strong>Optie.</strong> Geldt t/m {dm(einde)}, {nogGeldig(nu.datum, einde)}.
        </p>
      )}
      {voorbij && <p className="let-op" style={{ marginTop: 10 }}>Dit verblijf is alweer voorbij.</p>}
      <Fout>{fout}</Fout>
      {!voorbij && (
        <>
          {einde && optieKan(b.van, nu.datum) && (
            <div className="stapel">
              <button
                type="button" className="knop"
                onClick={() => void wijzig(() => opslag.wijzigBoeking(b.id, { ...b, soort: 'definitief' }), 'Top, de boeking is nu definitief!', b)}
              >
                Maak definitief
              </button>
            </div>
          )}
          <div className="stapel twee">
            <button
              type="button" className="knop rand"
              onClick={() => {
                onthoud({ infoKeuze: b.id })
                sluit()
                ga({ scherm: 'info' })
              }}
            >
              Bekijk info
            </button>
            <button type="button" className="knop rand" onClick={() => deel(b)}>Deel</button>
            <button type="button" className="knop rand" onClick={() => zetVraag('aanpassen')}>Aanpassen</button>
            <button type="button" className="knop gevaar" onClick={() => zetVraag('verwijderen')}>Verwijderen</button>
          </div>
        </>
      )}
    </Venster>
  )
}
