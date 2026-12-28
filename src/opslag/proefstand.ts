// Alleen voor het testen: een ander moment, offline of een storing. De app zelf heeft hier geen knoppen voor.
import { type Datum, tijdstip } from '../kern/datum'

interface Stand {
  /** null = de echte tijd. */
  moment: { datum: Datum; min: number } | null
  offline: boolean
  geenWeer: boolean
  anderWasEerder: boolean
}

const SLEUTEL = 'ameland.test'
const BEGIN: Stand = {
  moment: null, offline: false, geenWeer: false, anderWasEerder: false,
}

const stand: Stand = (() => {
  try {
    return { ...BEGIN, ...(JSON.parse(localStorage.getItem(SLEUTEL) ?? '{}') as Partial<Stand>) }
  } catch {
    return BEGIN
  }
})()
const verzet = () => (stand.moment ? tijdstip(stand.moment.datum, stand.moment.min).getTime() - Date.now() : 0)
const verschil = verzet()

export const proefNu = (): Date => new Date(Date.now() + verschil)
export const proefStand = (): Stand => stand
