// Waar de app mee begint: de vaste lijstjes, verder is alles leeg.
// Echte namen en de plek van de sleutels staan hier bewust niet: deze code is openbaar.
import type { Gegevens } from './soorten'

/** Eerdere versies van de lijstjes. Wie die nog heeft en niets aanpaste, krijgt de nieuwe. */
export const OUDE_LIJSTJES = [
  'Gaskraan openzetten|Water aansluiten|Koelkast aanzetten|Windschermen nakijken|Kachel uit en afgekoeld|Gaskraan dicht|Koelkast leeg|Ramen en deuren op slot|Afval mee naar de container|[Tips van pa en ma]',
  'Sleutel van de caravan ophalen|Water aanzetten, in de put aan de achterkant|Gasfles opendraaien, aan de kopse kant van de caravan|Sleutel van het schuurtje pakken|Koelkast aanzetten|Windschermen nakijken|Gasfles dichtdraaien|Water afsluiten|Kachel uit en afgekoeld|Koelkast leeg|Ramen en deuren op slot|Afval mee naar de container|Het elektrische kacheltje gebruiken als het koud is|De stroom aan laten, die staat er altijd op|De tv op stand-by laten|De andere kachel gebruiken, die is oud en wordt nog nagekeken',
]

const punten = (groep: string, teksten: string[]) => teksten.map((tekst, i) => ({ id: `${groep}-${i}`, tekst }))

export const begin = (): Gegevens => ({
  // Alleen op de eigen pc gevuld, uit GEHEIM-boekingen.json, in de openbare versie leeg.
  agenda: { boekingen: __EIGEN_BOEKINGEN__ },
  post: [],
  inhoud: {
    aankomst: punten('komst', [
      'Sleutel van de caravan ophalen', 'Water aanzetten, in de put aan de achterkant',
      'Gasfles opendraaien, aan de kopse kant van de caravan', 'Sleutel van het schuurtje pakken',
    ]),
    vertrek: punten('weg', ['Gasfles dichtdraaien', 'Water afsluiten']),
    wel: punten('wel', [
      'Elektrische kachel gebruiken', 'De stroom aan laten, die staat er altijd op',
      'De tv op stand-by laten',
    ]),
    niet: punten('niet', ['De andere kachel gebruiken']),
  },
  gastenboek: [],
})

const VERZONNEN = /^(voorbeeld|post|foto)-\d+$/
/** Haalt de verzonnen voorbeelden van eerdere versies weg. Wat iemand zelf invulde, blijft. */
export function zonderVoorbeelden(g: Gegevens): Gegevens {
  const echt = <T extends { id: string }>(r: T[]) => r.filter((q) => !VERZONNEN.test(q.id))
  const { aankomst, vertrek, wel, niet } = g.inhoud
  const oud = OUDE_LIJSTJES.includes([...aankomst, ...vertrek, ...wel, ...niet].map((p) => p.tekst).join('|'))
  const eigen = echt(g.agenda.boekingen)
  const nieuw = begin()
  return {
    agenda: {
      boekingen: [
        ...eigen,
        ...nieuw.agenda.boekingen.filter((b) => !eigen.some((q) => q.id === b.id || (!q.verwijderdOp && q.van < b.tot && q.tot > b.van))),
      ],
    },
    post: echt(g.post),
    inhoud: oud ? nieuw.inhoud : g.inhoud,
    gastenboek: echt(g.gastenboek),
  }
}
