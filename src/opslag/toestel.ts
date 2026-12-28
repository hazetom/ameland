// Wat alleen op deze telefoon hoort: je naam, je eigen boekingen en je vinkjes.
import { useSyncExternalStore } from 'react'

export interface Toestel {
  naam: string
  /** Boekingen die op deze telefoon zijn gemaakt. */
  mijn: string[]
  /** De boeking die je bij Info hebt gekozen. */
  infoKeuze: string | null
  /** Afgevinkte punten van de lijstjes. */
  vinkjes: string[]
  /** Boekingen waarvoor de vraag op de vertrekdag al is gesteld. */
  gevraagd: string[]
  familiecode: string | null
}

const SLEUTEL = 'ameland.toestel'
const LEEG: Toestel = { naam: '', mijn: [], infoKeuze: null, vinkjes: [], gevraagd: [], familiecode: null }

const lees = (): Toestel => {
  try {
    return { ...LEEG, ...(JSON.parse(localStorage.getItem(SLEUTEL) ?? '{}') as Partial<Toestel>) }
  } catch {
    return LEEG
  }
}

let stand = lees()
const luisteraars = new Set<() => void>()

export function onthoud(deel: Partial<Toestel> | ((t: Toestel) => Partial<Toestel>)) {
  stand = { ...stand, ...(typeof deel === 'function' ? deel(stand) : deel) }
  try {
    localStorage.setItem(SLEUTEL, JSON.stringify(stand))
  } catch {
    // Vol of geblokkeerd: dan geldt het alleen tot je de app sluit.
  }
  luisteraars.forEach((l) => l())
}
export const wisToestel = () => onthoud(LEEG)

export const useToestel = (): Toestel =>
  useSyncExternalStore(
    (l) => {
      luisteraars.add(l)
      return () => luisteraars.delete(l)
    },
    () => stand,
  )
