import { useSyncExternalStore } from 'react'
import type { Datum } from './kern/datum'

export type Route =
  | { scherm: 'boeken' }
  | { scherm: 'formulier'; van: Datum; tot: Datum; id?: string }
  | { scherm: 'geboekt'; id: string }
  | { scherm: 'info' }
  | { scherm: 'caravan' }
  | { scherm: 'briefje' }
  | { scherm: 'lijstjes' }
  | { scherm: 'gastenboek' }
  | { scherm: 'foto' }
  | { scherm: 'familiecode' }

export const TAB: Record<Route['scherm'], 'boeken' | 'info' | 'caravan' | 'gastenboek' | null> = {
  boeken: 'boeken', formulier: 'boeken', geboekt: 'boeken', info: 'info', caravan: 'caravan',
  briefje: 'caravan', lijstjes: 'caravan', gastenboek: 'gastenboek', foto: 'gastenboek', familiecode: null,
}

// Het scherm staat in de geschiedenis van de browser en niet in het adres. Zo werkt
// de terugknop van de telefoon, en blijf je na verversen op hetzelfde scherm.
const START: Route = { scherm: 'boeken' }
const huidig = (): Route => (history.state?.scherm in TAB ? (history.state as Route) : START)
let route = huidig()
const luisteraars = new Set<() => void>()
const vertel = () => luisteraars.forEach((l) => l())

window.addEventListener('popstate', () => {
  route = huidig()
  vertel()
})

export function ga(naar: Route, vervang = false) {
  route = naar
  try {
    history[vervang ? 'replaceState' : 'pushState'](naar, '')
  } catch {
    // Mag niet in elk ingesloten venster. Dan werkt alleen de terugknop van de telefoon niet.
  }
  vertel()
}

export const useRoute = (): Route =>
  useSyncExternalStore(
    (l) => {
      luisteraars.add(l)
      return () => luisteraars.delete(l)
    },
    () => route,
  )
