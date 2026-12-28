import { useState } from 'react'
import type { Boeking } from '../kern/boekingen'
import { LOS_BESTAND } from '../instellingen'
import { deelTekst, whatsapp } from '../kern/delen'
import { Icoon } from './Icoon'
import { Venster } from './Venster'

/**
 * Opent het deelvenster van de telefoon met de tekst erin, je kiest zelf de app en de persoon of groep.
 * Kan dat niet, zoals op een computer, dan opent het venster hieronder.
 */
export async function deelMet(b: Boeking, anders: () => void) {
  // Een los bestand draait in een venster dat het deelmenu niet mag openen.
  if (LOS_BESTAND || !navigator.share) return anders()
  try {
    await navigator.share({ text: deelTekst(b) })
  } catch (e) {
    // AbortError: iemand sloot het deelvenster zelf weer.
    if ((e as Error).name !== 'AbortError') anders()
  }
}

export function DeelVenster({ b, sluit }: { b: Boeking; sluit: () => void }) {
  const [stand, zet] = useState<'' | 'ja' | 'nee'>('')
  const tekst = deelTekst(b)
  return (
    <Venster titel="Deel je boeking" sluit={sluit}>
      <p className="ballon">{tekst}</p>
      <p style={{ marginTop: 14 }}>Vertel het rond! Je kiest zelf wie het krijgt.</p>
      <div className="stapel">
        <a className="knop" href={whatsapp(tekst)} target="_blank" rel="noopener" onClick={sluit}><Icoon naam="praat" />Kies iemand in WhatsApp</a>
        <button
          type="button" className="knop rand"
          onClick={() => {
            try {
              navigator.clipboard.writeText(tekst).then(() => zet('ja'), () => zet('nee'))
            } catch {
              zet('nee')
            }
          }}
        >
          {stand === 'ja' ? 'Gekopieerd' : 'Kopieer de tekst'}
        </button>
      </div>
      <p role="status" className="sub" style={{ marginTop: 10 }}>
        {stand === 'ja' && 'Gelukt! Plak de tekst waar je maar wilt.'}
        {stand === 'nee' && 'Kopiëren lukt hier niet. Houd je vinger op de tekst om hem te selecteren.'}
      </p>
    </Venster>
  )
}
