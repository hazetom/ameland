import { useApp } from '../appstand'
import { Venster } from '../onderdelen/Venster'
import { onthoud, useToestel } from '../opslag/toestel'
import { ga, type Route } from '../route'

/** Op je vertrekdag vraagt de app een keer of je iets wilt achterlaten. */
export function Vertrekdag() {
  const { bezet, nu } = useApp()
  const { mijn, gevraagd } = useToestel()
  const b = bezet.find((q) => q.tot === nu.datum && mijn.includes(q.id) && !gevraagd.includes(q.id))
  if (!b) return null
  const klaar = (naar?: Route) => {
    onthoud((t) => ({ gevraagd: [...t.gevraagd, b.id] }))
    if (naar) ga(naar)
  }
  return (
    <Venster titel="Goede reis naar huis!" sluit={() => klaar()}>
      <p>Was het leuk? Laat nog iets achter voor wie na jullie komt.</p>
      <div className="stapel">
        <button type="button" className="knop" onClick={() => klaar({ scherm: 'foto' })}>Een foto in het gastenboek</button>
        <button type="button" className="knop rand" onClick={() => klaar({ scherm: 'briefje' })}>Een briefje in een fles</button>
        <button type="button" className="knop tekst" onClick={() => klaar()}>Nu niet</button>
      </div>
    </Venster>
  )
}
