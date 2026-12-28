import { useState } from 'react'
import { PROEF } from '../instellingen'
import { leesCode } from '../kern/familiecode'
import { Fout } from '../onderdelen/Klein'
import { Tafereel } from '../onderdelen/Tekeningen'
import { onthoud } from '../opslag/toestel'
import { ga } from '../route'

export function Familiecode() {
  const [invoer, zet] = useState('')
  const [fout, zetFout] = useState(false)
  return (
    <div className="rol">
      <Tafereel hoogte={290} water={214} golven={[246, 268]} bootX={168} zon={{ x: 96, y: 128 }} klasse="klaar">
        <h1 className="kop1" style={{ fontSize: 32 }} tabIndex={-1}>Caravan Ameland</h1>
        <p>Alleen voor de familie</p>
      </Tafereel>
      <form
        className="formulier" noValidate
        onSubmit={(e) => {
          e.preventDefault()
          const code = leesCode(invoer)
          if (!code) return zetFout(true)
          if (!PROEF) onthoud({ familiecode: code })
          ga({ scherm: 'boeken' }, true)
        }}
      >
        <div>
          <label className="vraag" htmlFor="code">Plak hier de familielink</label>
          <input
            id="code" className="invoer" type="text" value={invoer} autoComplete="off" autoCapitalize="off" spellCheck={false}
            aria-invalid={fout} aria-describedby={fout ? 'code-fout' : 'code-uitleg'}
            onChange={(e) => {
              zet(e.target.value)
              zetFout(false)
            }}
          />
          {fout ? (
            <Fout id="code-fout">Deze link klopt niet. Kopieer de hele link uit de familie-app en plak hem hier.</Fout>
          ) : (
            <p id="code-uitleg" className="sub" style={{ marginTop: 6 }}>Je vindt de link in de familie-app. Je hoeft dit maar één keer te doen.</p>
          )}
        </div>
        <button type="submit" className="knop">Naar de caravan</button>
        {PROEF && <button type="button" className="knop tekst" onClick={() => ga({ scherm: 'boeken' })}>Terug naar de proefversie</button>}
      </form>
    </div>
  )
}
