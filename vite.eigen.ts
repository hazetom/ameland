// Echte boekingen met echte namen staan alleen op de eigen pc, in GEHEIM-boekingen.json.
// De openbare versie (npm run build) krijgt ze nooit mee.
import { existsSync, readFileSync } from 'node:fs'

const BESTAND = 'GEHEIM-boekingen.json'
export const vast = (eigen: boolean, weer: unknown = null) => ({
  __EIGEN_BOEKINGEN__: eigen && existsSync(BESTAND) ? JSON.stringify(JSON.parse(readFileSync(BESTAND, 'utf8'))) : '[]',
  __WEER__: JSON.stringify(weer),
  __WEER_VAN__: String(Date.now()),
})
