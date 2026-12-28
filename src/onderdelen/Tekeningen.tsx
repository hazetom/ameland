// De tekeningen van "Levend strand", overgenomen uit het ontwerp.
import type { ReactNode } from 'react'

/** De veerboot, 50 breed. */
export const Boot = ({ x, y, schaal = 1 }: { x: number; y: number; schaal?: number }) => (
  <g transform={`translate(${x} ${y}) scale(${schaal})`}>
    <path d="M0 13H50L43 23H6Z" fill="#23424D" />
    <path d="M3 16.500H48" stroke="#B02A24" strokeWidth="2" />
    <rect x="8" y="6" width="34" height="7" fill="#FFFFFF" />
    <rect x="15" y="0" width="20" height="6" fill="#FFFFFF" />
    <rect x="30" y="-6" width="5" height="6" fill="#B02A24" />
    <path d="M11 9.500h28" stroke="#7FA9B7" strokeWidth="2.500" strokeDasharray="3 2.500" />
  </g>
)

export const Fles = ({ vulling, rand, etiket }: { vulling: string; rand: number; etiket: number }) => (
  <>
    <rect x="1" y="10" width="7" height="8" rx="1.500" fill="#B98A5A" />
    <path
      d="M7.500 9.500H18C22 5 25 3 30 3H54a8 8 0 0 1 8 8v6a8 8 0 0 1-8 8H30c-5 0-8-2-12-6.500H7.500z"
      fill={vulling} stroke="#2D6476" strokeWidth={rand} strokeLinejoin="round"
    />
    <rect x="28" y="8.500" width="25" height="11" rx="2" fill="#FFFFFF" stroke="#2D6476" strokeWidth={etiket} />
    <path d="M32 12.500h13M32 15.800h9" stroke="#55646A" strokeWidth={etiket} strokeLinecap="round" />
  </>
)

/** De witte golf onderaan een foto. */
export const FotoGolf = () => (
  <svg height="34" viewBox="0 0 390 34" preserveAspectRatio="none" aria-hidden="true">
    <path d="M0 18C60 2 120 4 190 16S330 30 390 8V34H0Z" fill="#FFFFFF" />
  </svg>
)

const zonPlek = (deel: number) => {
  const hoek = Math.PI * (1 - deel)
  return { x: 195 + 169 * Math.cos(hoek), y: 236 - 92 * Math.sin(hoek) }
}

interface TafereelProps {
  hoogte: number
  /** Hoogte van de waterlijn. */
  water: number
  /** Hoogte van de donkere en de witte golf. */
  golven: [number, number]
  bootX: number
  /** Vaste plek van de zon. */
  zon?: { x: number; y: number }
  /** Stand van de zon op zijn boog, 0 tot 1. null = onder. */
  zonDeel?: number | null
  klasse?: string
  children: ReactNode
}

export function Tafereel({ hoogte, water, golven: [g1, g2], bootX, zon, zonDeel, klasse = '', children }: TafereelProps) {
  const boog = zonDeel !== undefined
  const nacht = zonDeel === null
  const plek = zon ?? (typeof zonDeel === 'number' ? zonPlek(zonDeel) : null)
  return (
    <div className={`tafereel ${klasse} ${nacht ? 'nacht' : ''}`}>
      <svg width="390" height={hoogte} viewBox={`0 0 390 ${hoogte}`} aria-hidden="true">
        <rect width="390" height={hoogte - 2} fill="#DCEAF0" />
        {boog && !nacht && (
          <path d="M26 236A169 92 0 0 1 364 236" fill="none" stroke="#8FB0BD" strokeWidth="2" strokeDasharray="2 7" strokeLinecap="round" />
        )}
        {plek && (
          <>
            <circle cx={plek.x} cy={plek.y} r="16" fill="#E5A93C" />
            <circle cx={plek.x} cy={plek.y} r="23" fill="none" stroke="#E5A93C" strokeWidth="2" opacity="0.45" />
          </>
        )}
        <g transform={`translate(0 ${water - 236})`}>
          <path d="M0 238V227H58L92 238Z" fill="#8FAE88" />
          <path d="M352 222l2-40h9l2 40z" fill="#FFFFFF" />
          <path d="M352.800 210l.5-10h10.500l.5 10zM353.900 190l.2-5h8.800l.2 5z" fill="#B02A24" />
          <rect x="353" y="175" width="11" height="7" rx="1.500" fill="#23424D" />
          <path d="M246 238C268 230 280 220 302 222S330 214 350 219 378 212 390 216V238Z" fill="#E2D2AE" />
          <path d="M296 223C306 219 322 216 334 217 326 223 312 225 296 223ZM362 218C372 212 384 212 390 214V222Z" fill="#8FAE88" />
        </g>
        <rect y={water} width="390" height={hoogte - water - 2} fill="#A9CCD6" />
        <Boot x={bootX} y={water - 14} />
        <path
          d={`M0 ${g1}C50 ${g1 - 7} 90 ${g1 - 7} 140 ${g1}S240 ${g1 + 7} 290 ${g1} 360 ${g1 - 6} 390 ${g1 - 2}V${hoogte - 2}H0Z`}
          fill="#6FA3B2"
        />
        {nacht && <rect width="390" height={hoogte - 2} fill="#16272E" opacity="0.72" />}
        <path
          d={`M0 ${g2}C60 ${g2 - 14} 120 ${g2 - 12} 190 ${g2 + 2}S330 ${g2 + 16} 390 ${g2 - 6}V${hoogte}H0Z`}
          fill="#FFFFFF"
        />
      </svg>
      <div className="inhoud">{children}</div>
    </div>
  )
}

/** De golf onderaan de foto bovenin een scherm: een rand zand en dan wit. */
export const HeldGolf = () => (
  <svg height="40" viewBox="0 0 390 40" preserveAspectRatio="none" aria-hidden="true">
    <path d="M0 18C60 2 120 4 190 16S330 32 390 8V40H0Z" fill="#F3E9D2" />
    <path d="M0 28C60 12 120 14 190 26S330 40 390 18V40H0Z" fill="#FFFFFF" />
  </svg>
)

const FLESSEN = [[22, 56, -8], [150, 60, 10], [282, 50, -14], [84, 98, 14], [206, 100, -10], [302, 106, 6]] as const
/** Het strand onder de foto, met voor elk briefje een flesje. */
export const Strand = ({ aantal }: { aantal: number }) => {
  const hoogte = aantal > 3 ? 154 : 112
  return (
    <svg
      viewBox={`0 0 390 ${hoogte}`} role="img"
      aria-label={`${aantal} ${aantal === 1 ? 'flesje met een briefje' : 'flesjes met briefjes'} op het strand`}
    >
      <path d="M0 18C60 2 120 4 190 16S330 32 390 8V160H0Z" fill="#FFFFFF" />
      <path d="M0 24C60 8 120 10 190 22S330 38 390 14V160H0Z" fill="#E2D2AE" />
      <path d="M0 34C60 18 120 20 190 32S330 48 390 24V160H0Z" fill="#F3E9D2" />
      {FLESSEN.slice(0, aantal).map(([x, y, r], i) => (
        <g key={i} className="fles" transform={`translate(${x} ${y}) rotate(${r}) scale(1.15)`}>
          <Fles vulling="#DDECEC" rand={1.5} etiket={1.1} />
        </g>
      ))}
    </svg>
  )
}
