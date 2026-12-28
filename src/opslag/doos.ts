// localStorage met een vangnet: is die geblokkeerd of vol, dan onthoudt de app het tot je hem sluit.
const los = new Map<string, string | null>()

export const doos = {
  lees(sleutel: string): string | null {
    if (los.has(sleutel)) return los.get(sleutel)!
    try {
      return localStorage.getItem(sleutel)
    } catch {
      return null
    }
  },
  schrijf(sleutel: string, tekst: string) {
    try {
      localStorage.setItem(sleutel, tekst)
      los.delete(sleutel)
    } catch {
      los.set(sleutel, tekst)
    }
  },
  wis(sleutel: string) {
    los.delete(sleutel)
    try {
      localStorage.removeItem(sleutel)
    } catch {
      // Dan stond er ook niets.
    }
  },
}
