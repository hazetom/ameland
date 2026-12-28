import { type ReactNode, useEffect, useId, useRef } from 'react'
import { Icoon } from './Icoon'

/** Een venster over de app heen. Sluit met het kruis, Escape of een tik ernaast. */
export function Venster({ titel, sluit, klasse, children }: { titel: string; sluit: () => void; klasse?: string; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  const kop = useRef<HTMLHeadingElement>(null)
  const id = useId()
  useEffect(() => {
    const d = ref.current!
    const vorige = document.activeElement as HTMLElement | null
    if (!d.open) d.showModal()
    kop.current!.focus()
    return () => {
      d.close()
      // Terug naar de knop die het venster opende.
      if (vorige?.isConnected) vorige.focus()
    }
  }, [])
  return (
    <dialog
      ref={ref} className={klasse} aria-labelledby={id}
      onCancel={(e) => {
        e.preventDefault()
        sluit()
      }}
      onClick={(e) => e.target === ref.current && sluit()}
    >
      <div className="kopregel">
        <h2 id={id} ref={kop} tabIndex={-1}>{titel}</h2>
        <button type="button" className="kaal" aria-label="Sluiten" onClick={sluit}>
          <Icoon naam="kruis" />
        </button>
      </div>
      {children}
    </dialog>
  )
}
