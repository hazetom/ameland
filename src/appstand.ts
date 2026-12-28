import { createContext, useContext, useEffect, useState } from 'react'
import { AgendaFout, type Boeking } from './kern/boekingen'
import type { Moment } from './kern/datum'
import { haalWeer, bewaardWeer, type Weer } from './kern/weer'
import { PROEF } from './instellingen'
import { proefStand } from './opslag/proefstand'
import type { Gegevens, Opslag } from './opslag/soorten'

export interface AppStand {
  g: Gegevens
  /** Alle boekingen die nu tellen, op volgorde. */
  bezet: Boeking[]
  nu: Moment
  opslag: Opslag
  offline: boolean
  weer: WeerStand
  /** Toont een korte melding, eventueel met een knop om het ongedaan te maken. */
  meld: (tekst: string, ongedaan?: () => Promise<unknown>) => void
  /** Deelt de tekst van een boeking met wie je wilt. */
  deel: (b: Boeking) => void
  /** Opent het venster van een boeking. */
  bekijk: (id: string) => void
}

export const AppContext = createContext<AppStand | null>(null)
export const useApp = (): AppStand => useContext(AppContext)!

export function foutTekst(e: unknown): string {
  if (e instanceof AgendaFout)
    return {
      bezet: 'Ai, deze dagen zijn net door iemand anders geboekt. Prik even andere dagen.',
      weg: 'Hé, deze boeking is er niet meer. Kijk even in de kalender hoe het er nu voor staat.',
      offline: 'Je bent even offline. Probeer het opnieuw zodra je weer internet hebt.',
      ongeldig: 'Hier klopt iets niet. Kijk de dagen en de tekst nog even na.',
    }[e.soort]
  return 'Oeps, er ging iets mis. Probeer het zo nog een keer.'
}

export interface WeerStand {
  weer: Weer | null
  /** Het ophalen is niet gelukt. Weer kan dan nog een oudere stand zijn. */
  mislukt: boolean
  opnieuw: () => void
}

export function useWeer(): WeerStand {
  const geenWeer = PROEF && proefStand().geenWeer
  const [echt, zet] = useState<{ weer: Weer | null; mislukt: boolean }>(() => ({ weer: bewaardWeer(), mislukt: false }))
  const haal = async (vers: boolean) => {
    if (geenWeer) return
    try {
      zet({ weer: await haalWeer(vers), mislukt: false })
    } catch {
      zet({ weer: bewaardWeer(), mislukt: true })
    }
  }
  useEffect(() => {
    void haal(false)
    const klok = setInterval(() => void haal(false), 5 * 60e3)
    const online = () => void haal(false)
    window.addEventListener('online', online)
    return () => {
      clearInterval(klok)
      window.removeEventListener('online', online)
    }
  }, [])

  const opnieuw = () => void haal(true)
  if (geenWeer) return { weer: null, mislukt: true, opnieuw }
  return { ...echt, opnieuw }
}
