import { get, set } from 'idb-keyval'
import { begin, zonderVoorbeelden } from './begin'
import { doos } from './doos'
import type { Kluis } from './proef'
import type { Gegevens } from './soorten'

const SLEUTEL = 'ameland.proef.1'

let rij: Promise<unknown> = Promise.resolve()
const fotos = new Map<string, string>()

export const browserKluis: Kluis = {
  lees() {
    try {
      const t = doos.lees(SLEUTEL)
      if (t) return zonderVoorbeelden(JSON.parse(t) as Gegevens)
    } catch {
      // Onleesbaar: begin opnieuw.
    }
    return begin()
  },
  schrijf: (g) => doos.schrijf(SLEUTEL, JSON.stringify(g)),
  opSlot(doe) {
    // Met een slot dat ook tussen twee tabbladen werkt. Mag dat hier niet, dan op volgorde binnen dit tabblad.
    let bezig = false
    const eenKeer = () => ((bezig = true), doe())
    const uit = rij.then(async () => {
      try {
        if (navigator.locks) return (await navigator.locks.request(SLEUTEL, eenKeer)) as Awaited<ReturnType<typeof doe>>
      } catch (e) {
        if (bezig) throw e
      }
      return doe()
    })
    rij = uit.catch(() => {})
    return uit
  },
  bijWijziging(luister) {
    const f = (e: StorageEvent) => {
      if (e.key === SLEUTEL || e.key === null) luister()
    }
    window.addEventListener('storage', f)
    return () => window.removeEventListener('storage', f)
  },
  async bewaarFoto(id, foto) {
    try {
      await set(`foto.${id}`, foto)
    } catch {
      fotos.set(id, foto)
    }
  },
  async haalFoto(id) {
    try {
      return fotos.get(id) ?? (await get<string>(`foto.${id}`)) ?? null
    } catch {
      return null
    }
  },
}
