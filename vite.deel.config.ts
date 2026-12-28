// Bouwt de proefversie als een los bestand, om te laten zien zonder installeren.
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'
import { ADRES } from './src/kern/weer'
import { vast } from './vite.eigen'

const allesInEen = (): Plugin => ({
  name: 'alles-in-een',
  enforce: 'post',
  generateBundle(_, bundel) {
    const pagina = bundel['index.html']
    if (pagina?.type !== 'asset') return
    let js = '', css = ''
    for (const [naam, deel] of Object.entries(bundel)) {
      if (deel.type === 'chunk') js += deel.code
      else if (naam.endsWith('.css')) css += deel.source
      else continue
      delete bundel[naam]
    }
    const zoek = 'Proefversie van een app voor een gedeelde vakantiecaravan op Ameland. Je bekijkt een kalender met vrije dagen, doet alsof je boekt, en ziet boten, getij, briefjes en een gastenboek.'
    pagina.source = String(pagina.source)
      .replace(/<script[^>]*><\/script>/g, '')
      .replace(/<link[^>]*>/g, '')
      .replace('</title>', () => `</title><meta name="claude:search" content="${zoek}"><style>${css}</style>`)
      .replace('</body>', () => `<script type="module">${js.replaceAll('</script', '<\\/script')}</script></body>`)
  },
})

// Het losse bestand mag zelf niets ophalen. Daarom gaat het echte weer van nu mee, met de tijd erbij.
const weer = await fetch(ADRES).then((r) => (r.ok ? r.json() : null), () => null)

export default defineConfig({
  define: vast(true, weer),
  base: './',
  publicDir: false,
  build: { outDir: 'dist-deel', assetsInlineLimit: 1e8, cssCodeSplit: false, modulePreload: false },
  plugins: [react(), allesInEen()],
})
