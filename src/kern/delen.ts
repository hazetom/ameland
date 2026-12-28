import { type Datum, dm, periodeMetDag, plus } from './datum'
import { type Boeking, vervaltOp } from './boekingen'

/** De tekst om te delen. Bewust zonder familielink: wie die heeft, kan overal bij. */
export function deelTekst(b: Boeking): string {
  const wanneer = periodeMetDag(b.van, b.tot)
  const einde = vervaltOp(b)
  return einde
    ? `Optie op de caravan! 🏖️ Van ${wanneer}, door: ${b.naam}. Geldt t/m ${dm(einde)}. Wil jij dan ook? Laat het even weten.`
    : `Ameland, we komen eraan! 🌊 De caravan is geboekt van ${wanneer}, door: ${b.naam}.`
}

export const whatsapp = (tekst: string): string =>
  `https://wa.me/?text=${encodeURIComponent(tekst)}`

const kaal = (d: Datum) => d.replaceAll('-', '')
const veilig = (t: string) => t.replace(/([\\;,])/g, '\\$1').replace(/\r?\n/g, '\\n')

/** Een agendabestand (.ics) met hele dagen, inclusief de vertrekdag. */
export function agendaBestand(b: Boeking, nu: Date): string {
  const optie = b.soort === 'optie' ? ' (optie)' : ''
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Caravan Ameland//NL',
    'BEGIN:VEVENT',
    `UID:${b.id}@caravan-ameland`,
    `DTSTAMP:${nu.toISOString().replace(/[-:]|\.\d+/g, '')}`,
    `DTSTART;VALUE=DATE:${kaal(b.van)}`,
    `DTEND;VALUE=DATE:${kaal(plus(b.tot, 1))}`,
    `SUMMARY:${veilig(`Caravan Ameland${optie}`)}`,
    `DESCRIPTION:${veilig(`Geboekt door ${b.naam}`)}`,
    'TRANSP:TRANSPARENT',
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ].join('\r\n')
}
