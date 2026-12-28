// Datums zijn overal tekst: JJJJ-MM-DD in Nederlandse tijd. Rekenen gaat via UTC,
// zodat de zomertijd nooit een dag kan verschuiven.
export type Datum = string

const DAG = 864e5
const nr = (d: Datum) => Math.round(Date.parse(d + 'T00:00:00Z') / DAG)
const vanNr = (n: number): Datum => new Date(n * DAG).toISOString().slice(0, 10)

export const plus = (d: Datum, dagen: number): Datum => vanNr(nr(d) + dagen)
/** Aantal dagen (nachten) van a naar b. */
export const verschil = (a: Datum, b: Datum): number => nr(b) - nr(a)
export const kleinste = (a: Datum, b: Datum): Datum => (a < b ? a : b)
export const grootste = (a: Datum, b: Datum): Datum => (a > b ? a : b)

/** 0 = zondag, 6 = zaterdag. */
export const weekdag = (d: Datum): number => new Date(nr(d) * DAG).getUTCDay()
export const dag = (d: Datum): number => Number(d.slice(8))
/** 1 = januari. */
export const maand = (d: Datum): number => Number(d.slice(5, 7))
export const jaar = (d: Datum): number => Number(d.slice(0, 4))
export const maak = (j: number, m: number, d: number): Datum =>
  new Date(Date.UTC(j, m - 1, d)).toISOString().slice(0, 10)

const WD = ['zo', 'ma', 'di', 'wo', 'do', 'vr', 'za'] as const
const WD_LANG = ['zondag', 'maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag']
const MND = ['jan', 'feb', 'mrt', 'april', 'mei', 'juni', 'juli', 'aug', 'sept', 'okt', 'nov', 'dec']
export const MAANDEN = [
  'januari', 'februari', 'maart', 'april', 'mei', 'juni',
  'juli', 'augustus', 'september', 'oktober', 'november', 'december',
]

export type Weekdag = (typeof WD)[number]
export const wd = (d: Datum): Weekdag => WD[weekdag(d)]!
/** maandag */
export const wdLang = (d: Datum): string => WD_LANG[weekdag(d)]!
/** sept */
export const maandKort = (d: Datum): string => MND[maand(d) - 1]!
/** 9 juli */
export const dm = (d: Datum): string => `${dag(d)} ${MND[maand(d) - 1]}`
/** vr 9 juli */
export const label = (d: Datum): string => `${wd(d)} ${dm(d)}`
/** Donderdag 1 juli */
export const voluit = (d: Datum): string => {
  const w = WD_LANG[weekdag(d)]!
  return `${w[0]!.toUpperCase()}${w.slice(1)} ${dag(d)} ${MAANDEN[maand(d) - 1]}`
}
/** 14 juni 2027 */
export const metJaar = (d: Datum): string => `${dag(d)} ${MAANDEN[maand(d) - 1]} ${jaar(d)}`

const zelfdeMaand = (a: Datum, b: Datum) => a.slice(0, 7) === b.slice(0, 7)
/** 2 t/m 5 juli, of 31 juli t/m 7 aug */
export const periode = (a: Datum, b: Datum): string =>
  `${zelfdeMaand(a, b) ? dag(a) : dm(a)} t/m ${dm(b)}`
/** vr 2 t/m ma 5 juli */
export const periodeMetDag = (a: Datum, b: Datum): string =>
  `${wd(a)} ${zelfdeMaand(a, b) ? dag(a) : dm(a)} t/m ${label(b)}`

export const nachten = (n: number): string => `${n} ${n === 1 ? 'nacht' : 'nachten'}`
export const dagen = (n: number): string => `${n} ${n === 1 ? 'dag' : 'dagen'}`

/** Een moment op de klok in Nederland. */
export interface Moment {
  datum: Datum
  /** Minuten na middernacht. */
  min: number
}

const nl = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Europe/Amsterdam',
  year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
})

export function moment(t: Date): Moment {
  const [datum, klok] = nl.format(t).split(' ') as [string, string]
  return { datum, min: minuten(klok) }
}

/** Het echte tijdstip bij een Nederlandse datum en kloktijd. */
export function tijdstip(datum: Datum, min: number): Date {
  const doel = Date.parse(datum + 'T00:00:00Z') + min * 60e3
  let t = doel
  for (let i = 0; i < 2; i++) {
    const m = moment(new Date(t))
    t += doel - (Date.parse(m.datum + 'T00:00:00Z') + m.min * 60e3)
  }
  return new Date(t)
}

/** '09:45' wordt 585 */
export function minuten(klok: string): number {
  const [u, m] = klok.split(':')
  return Number(u) * 60 + Number(m)
}
/** 585 wordt '9.45' */
export function klok(min: number): string {
  const m = ((Math.round(min) % 1440) + 1440) % 1440
  return `${Math.floor(m / 60)}.${String(m % 60).padStart(2, '0')}`
}
