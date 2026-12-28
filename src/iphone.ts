/**
 * Een app op het beginscherm van een iPhone deelt zijn opslag niet met Safari. Daarom moet de familiecode in het
 * adres staan dat de iPhone bewaart. Met een manifest bewaart hij het vaste startadres, zonder manifest het adres van nu.
 */
export function bewaarCodeInAdres(code: string | null) {
  const iphone = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1)
  if (!iphone || !code) return
  document.querySelector('link[rel=manifest]')?.remove()
  if (location.hash !== `#f=${code}`) history.replaceState(history.state, '', `#f=${code}`)
}
