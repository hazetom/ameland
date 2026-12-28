/**
 * Fase 2 vult hier de Firebase-instellingen in. Zolang die er niet zijn,
 * draait de app als proefversie met voorbeeldgegevens in de browser zelf.
 */
export const FIREBASE: Record<string, string> | null = null
export const PROEF = FIREBASE === null
/** De proefversie als een los bestand (npm run deelversie). Daarin mag de app geen bestand laten downloaden. */
export const LOS_BESTAND = import.meta.env.MODE === 'deel'
