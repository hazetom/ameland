export const FOTO_MAX = 1400
export const FOTO_BYTES = 300_000
const KLEIN_MAX = 480
const KLEIN_BYTES = 60_000

/** Verkleint in verhouding tot de langste kant past. Vergroot nooit. */
export function passend(b: number, h: number, max: number): { b: number; h: number } {
  const f = Math.min(1, max / Math.max(b, h))
  return { b: Math.round(b * f), h: Math.round(h * f) }
}

/** Bytes van een data-url in base64. */
export const bytes = (dataUrl: string): number =>
  Math.floor(((dataUrl.length - dataUrl.indexOf(',') - 1) * 3) / 4)

function teken(bron: ImageBitmap, max: number, kwaliteit: number): string {
  const { b, h } = passend(bron.width, bron.height, max)
  const doek = document.createElement('canvas')
  doek.width = b
  doek.height = h
  const pen = doek.getContext('2d')!
  pen.fillStyle = '#FFFFFF'
  pen.fillRect(0, 0, b, h)
  pen.drawImage(bron, 0, 0, b, h)
  return doek.toDataURL('image/jpeg', kwaliteit)
}

/**
 * Verkleint een foto op de telefoon zelf. De foto wordt opnieuw getekend,
 * daardoor verdwijnen locatie en andere verborgen gegevens vanzelf.
 */
export async function verklein(bestand: Blob): Promise<{ groot: string; klein: string }> {
  const bron = await createImageBitmap(bestand, { imageOrientation: 'from-image' })
  try {
    let groot = ''
    zoek: for (const max of [FOTO_MAX, 1200, 1000, 800])
      for (const k of [0.82, 0.72, 0.62, 0.5]) {
        groot = teken(bron, max, k)
        if (bytes(groot) <= FOTO_BYTES) break zoek
      }
    let klein = ''
    for (const k of [0.6, 0.45, 0.3]) {
      klein = teken(bron, KLEIN_MAX, k)
      if (bytes(klein) <= KLEIN_BYTES) break
    }
    return { groot, klein }
  } finally {
    bron.close()
  }
}
