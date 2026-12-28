import { useEffect, useState } from 'react'
import { Tafereel } from '../onderdelen/Tekeningen'

/** Zolang de gegevens nog niet binnen zijn. De eerste tel blijft het rustig, daarna zegt de app wat er speelt. */
export function Wachten({ offline, storing, opnieuw }: { offline: boolean; storing: boolean; opnieuw: () => void }) {
  const [lang, zet] = useState(0)
  useEffect(() => {
    const klokken = [setTimeout(() => zet(1), 700), setTimeout(() => zet(2), 12_000)]
    return () => klokken.forEach(clearTimeout)
  }, [])
  const mis = offline || storing || lang === 2
  return (
    <main className="rol">
      <Tafereel hoogte={290} water={214} golven={[246, 268]} bootX={168} zon={{ x: 96, y: 128 }} klasse="klaar">
        <h1 className="kop1" style={{ fontSize: 32 }}>Caravan Ameland</h1>
      </Tafereel>
      <div className="formulier" role="status">
        {!mis && lang > 0 && <p>Even de kalender erbij pakken.</p>}
        {mis && (
          <div className="leeg">
            <p><strong>{offline ? 'Je bent even offline' : 'De kalender wil even niet laden'}</strong></p>
            <p>{offline ? 'Zodra je weer internet hebt, haalt de app de kalender op.' : 'Heb je internet? Probeer het dan nog een keer.'}</p>
            <button type="button" className="knop rand" onClick={opnieuw}>Probeer opnieuw</button>
          </div>
        )}
      </div>
    </main>
  )
}
