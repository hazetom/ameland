const PADEN = {
  links: <path d="M15 5l-7 7 7 7" />,
  rechts: <path d="M9 5l7 7-7 7" />,
  persoon: <><circle cx="12" cy="8" r="3.5" /><path d="M5 20c.5-4 3-6 7-6s6.500 2 7 6" /></>,
  boot: <path d="M3 14h18l-2.500 5h-13zM6 14V9h9l3 5M9 9V5h3v4" />,
  caravan: <path d="M2 9l17-3 3 2v10H3V9M7 18v-6h4v6M15 11h4v3h-4zM17 6V3" />,
  min: <path d="M6 12h12" />,
  plus: <path d="M12 5v14M5 12h14" />,
  vink: <path d="M5 12.500l4.500 4.500L19 7.500" />,
  kruis: <path d="M6 6l12 12M18 6L6 18" />,
  klok: <><circle cx="12" cy="12" r="8.500" /><path d="M12 7v5l3.500 2" /></>,
  meenemen: <path d="M5 8h14l1 12H4zM9 8V6a3 3 0 0 1 6 0v2" />,
  repareren: <path d="M14.500 6.500a4 4 0 0 0-5 5L4 17v3h3l5.500-5.500a4 4 0 0 0 5-5L15 12l-3-3z" />,
  letop: <><path d="M2.500 12S6 6 12 6s9.500 6 9.500 6-3.500 6-9.500 6-9.500-6-9.500-6z" /><circle cx="12" cy="12" r="2.800" /></>,
  praat: <path d="M4 5h16v11H10l-5 4v-4H4z" />,
  kalender: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M3 10h18M8 3v4M16 3v4" /></>,
  boek: <path d="M12 6c-2-1.500-5-2-9-2v14c4 0 7 .5 9 2 2-1.500 5-2 9-2V4c-4 0-7 .5-9 2zM12 6v14" />,
  zon: <><circle cx="12" cy="12" r="4" /><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.600 5.600l1.400 1.400M17 17l1.400 1.400M5.600 18.400L7 17M17 7l1.400-1.400" /></>,
  half: <><path d="M8 6.500V5M3.500 11H2M4.500 7.500l-1-1M11.500 7.500l1-1" /><path d="M5.500 13a3.500 3.500 0 1 1 5.500-3.500" /><path d="M9 19h8.500a3.500 3.500 0 0 0 .3-7A5 5 0 0 0 8.300 13 3 3 0 0 0 9 19z" /></>,
  wolk: <path d="M7 18h10a4 4 0 0 0 .4-8A5.500 5.500 0 0 0 6.700 11 3.500 3.500 0 0 0 7 18z" />,
  regen: <path d="M7 14h10a4 4 0 0 0 .4-8A5.500 5.500 0 0 0 6.700 7 3.500 3.500 0 0 0 7 14zM8 18l-1 2.500M12.500 18l-1 2.500M17 18l-1 2.500" />,
  winkel: <path d="M4 9l1.500-5h13L20 9M4 9v11h16V9M4 9h16M9.500 20v-6h5v6" />,
  fiets: <><circle cx="6" cy="16" r="4" /><circle cx="18" cy="16" r="4" /><path d="M6 16l4-8h5l3 8M10 8l4 8h-8M14 5h2" /></>,
  feest: <path d="M4 20l5-12 7 7zM14 4v3M19 9h-3M18 4l-2 2" />,
  camera: <><path d="M4 7h4l1.500-2h5L16 7h4v12H4z" /><circle cx="12" cy="13" r="3.500" /></>,
}
export type IcoonNaam = keyof typeof PADEN

export const Icoon = ({ naam, maat = 24, dik = 2 }: { naam: IcoonNaam; maat?: number; dik?: number }) => (
  <svg
    width={maat} height={maat} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={dik}
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"
  >
    {PADEN[naam]}
  </svg>
)
