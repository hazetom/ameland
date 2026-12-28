// Haalt de hoog- en laagwatertijden (astronomisch getij) voor een heel seizoen op
// bij Rijkswaterstaat en schrijft ze naar data/getij-JAAR.json.
//
//   npm run getij            seizoen 2027
//   npm run getij -- 2028    ander jaar
//
// De app vraagt deze dienst nooit zelf op. Draai dit script een keer per jaar.
import { writeFile } from 'node:fs/promises'

const URL_RWS =
  'https://ddapi20-waterwebservices.rijkswaterstaat.nl/ONLINEWAARNEMINGENSERVICES/OphalenWaarnemingen'

// Het strand van de camping ligt aan de Noordzee. Nes ligt aan de Waddenzee en loopt
// ongeveer een uur achter. Wierumergronden is het dichtstbijzijnde Noordzee-station.
const STATION = { code: 'wierumergronden', naam: 'Wierumergronden, Noordzee' }

const jaar = Number(process.argv[2] ?? 2027)
const wacht = (ms) => new Promise((klaar) => setTimeout(klaar, ms))

const lokaal = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Europe/Amsterdam',
  dateStyle: 'short',
  timeStyle: 'short',
})

async function haal(begin, eind) {
  for (let poging = 1; ; poging++) {
    try {
      const antwoord = await fetch(URL_RWS, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: AbortSignal.timeout(20_000),
        body: JSON.stringify({
          Locatie: { Code: STATION.code },
          AquoPlusWaarnemingMetadata: {
            AquoMetadata: { Groepering: { Code: 'GETETBRKD2' }, ProcesType: 'astronomisch' },
          },
          Periode: {
            Begindatumtijd: `${begin}T00:00:00.000+01:00`,
            Einddatumtijd: `${eind}T00:00:00.000+01:00`,
          },
        }),
      })
      if (!antwoord.ok) throw new Error(`status ${antwoord.status}`)
      const inhoud = await antwoord.json()
      if (!inhoud.Succesvol) throw new Error(inhoud.Foutmelding ?? 'niet gelukt')
      return inhoud.WaarnemingenLijst
    } catch (fout) {
      if (poging === 4) throw fout
      console.log(`  poging ${poging} mislukt (${fout.message}), even wachten`)
      await wacht(3000 * poging)
    }
  }
}

// Een dag extra aan beide kanten, zodat de golf ook op de eerste en laatste dag klopt.
const grenzen = [
  `${jaar}-03-25`,
  ...[5, 6, 7, 8, 9, 10].map((m) => `${jaar}-${String(m).padStart(2, '0')}-01`),
  `${jaar}-11-02`,
]

const extremen = new Map()
for (let i = 0; i < grenzen.length - 1; i++) {
  console.log(`${grenzen[i]} tot ${grenzen[i + 1]}`)
  for (const reeks of await haal(grenzen[i], grenzen[i + 1])) {
    const isHoogte = reeks.AquoMetadata.Grootheid.Code === 'WATHTE'
    for (const m of reeks.MetingenLijst) {
      const tijd = new Date(m.Tijdstip).getTime()
      const e = extremen.get(tijd) ?? {}
      if (isHoogte) e.hoogte = m.Meetwaarde.Waarde_Numeriek
      else e.soort = m.Meetwaarde.Waarde_Alfanumeriek === 'hoogwater' ? 'vloed' : 'eb'
      extremen.set(tijd, e)
    }
  }
  await wacht(1200)
}

const dagen = {}
let vorige = null
for (const [tijd, { soort, hoogte }] of [...extremen].sort((a, b) => a[0] - b[0])) {
  if (!soort || typeof hoogte !== 'number') throw new Error(`Onvolledig op ${new Date(tijd).toISOString()}`)
  if (vorige && (vorige.soort === soort || tijd - vorige.tijd > 9 * 3600e3))
    throw new Error(`Gat in de reeks rond ${new Date(tijd).toISOString()}`)
  vorige = { tijd, soort }
  const [datum, klok] = lokaal.format(tijd).split(' ')
  ;(dagen[datum] ??= []).push([klok, soort, hoogte])
}

const regels = Object.entries(dagen).map(([d, e]) => `    ${JSON.stringify(d)}: ${JSON.stringify(e)}`)
const bestand = `data/getij-${jaar}.json`
await writeFile(
  bestand,
  `{
  "bron": "Rijkswaterstaat, astronomisch getij (GETETBRKD2)",
  "station": ${JSON.stringify(STATION.naam)},
  "opgehaald": "${new Date().toISOString().slice(0, 10)}",
  "toelichting": "Tijden in Nederlandse tijd, hoogte in cm ten opzichte van NAP. Gemaakt met scripts/haal-getij.mjs.",
  "dagen": {
${regels.join(',\n')}
  }
}
`,
)
console.log(`Klaar: ${extremen.size} standen op ${regels.length} dagen in ${bestand}`)
