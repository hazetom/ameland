import { useEffect, useRef, useState } from 'react'
import { useApp } from '../appstand'
import { metJaar } from '../kern/datum'
import { Icoon } from '../onderdelen/Icoon'
import { FotoGolf } from '../onderdelen/Tekeningen'
import type { Bericht } from '../opslag/soorten'
import { ga } from '../route'

const PER_KEER = 10

export function Gastenboek() {
  const { g, opslag } = useApp()
  const [aantal, zetAantal] = useState(PER_KEER)
  return (
    <div className="rol">
      <div className="gastkop">
        <h1 className="kop1" tabIndex={-1}>Gastenboek</h1>
        <p>Hé, laat een leuke foto en een berichtje achter! Zo kan iedereen een beetje meegenieten.</p>
        <button type="button" className="knop" onClick={() => ga({ scherm: 'foto' })}><Icoon naam="camera" />Voeg jouw foto toe</button>
      </div>
      <div className="berichten">
        {g.gastenboek.slice(0, aantal).map((b) => <Foto key={b.id} b={b} />)}
        {g.gastenboek.length > aantal && (
          <button type="button" className="knop rand" onClick={() => (zetAantal(aantal + PER_KEER), opslag.toonFotos(aantal + PER_KEER))}>Laat meer zien</button>
        )}
        {!g.gastenboek.length && (
          <div className="leeg">
            <p><strong>Het gastenboek is nog leeg</strong></p>
            <p>Wie trapt af? Het strand, de caravan of een gek hoofd, alles mag.</p>
          </div>
        )}
      </div>
    </div>
  )
}

/** Toont eerst de kleine foto en haalt de grote op zodra die in beeld komt. */
function Foto({ b }: { b: Bericht }) {
  const { opslag } = useApp()
  const vak = useRef<HTMLDivElement>(null)
  const [groot, zetGroot] = useState<string | null>(null)
  useEffect(() => {
    const kijk = new IntersectionObserver(([e]) => {
      if (!e!.isIntersecting) return
      kijk.disconnect()
      void opslag.groteFoto(b.id).then(zetGroot, () => {})
    }, { rootMargin: '300px' })
    kijk.observe(vak.current!)
    return () => kijk.disconnect()
  }, [b, opslag])
  const hoogte = Math.min(390, Math.max(220, Math.round((390 * b.h) / b.b)))
  return (
    <article>
      <div className="foto" ref={vak} style={{ height: hoogte }}>
        <img src={groot ?? b.klein} alt={`Foto van ${b.naam}`} />
        <FotoGolf />
      </div>
      <div className="tekst">
        <p className="zin">{b.zin}</p>
        <p className="wie">{b.naam}, {metJaar(b.datum)}</p>
      </div>
    </article>
  )
}
