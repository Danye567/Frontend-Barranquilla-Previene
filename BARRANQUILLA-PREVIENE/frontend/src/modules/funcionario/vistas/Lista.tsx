// Lista desplegable propia para los filtros. La del navegador no deja limitar su altura
// ni darle estilo, y con muchos barrios se salía de la pantalla.
import { useEffect, useId, useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'
import { Check, ChevronDown } from 'lucide-react'
import './Lista.css'

type Props = { etiqueta: string; valor: string; opciones: [string, string][]; onCambio: (valor: string) => void }
type Caja = { arriba: boolean; derecha: boolean; alto: number }

export default function Lista({ etiqueta, valor, opciones, onCambio }: Props) {
  const id = useId()
  const boton = useRef<HTMLButtonElement>(null)
  const lista = useRef<HTMLUListElement>(null)
  const [caja, setCaja] = useState<Caja | null>(null)
  const [activa, setActiva] = useState(0)
  const todas: [string, string][] = [['', 'Todos'], ...opciones]
  const elegida = Math.max(todas.findIndex(([v]) => v === valor), 0)

  // La lista abre hacia donde haya más espacio y nunca más alta que ese espacio.
  function abrir() {
    const r = boton.current!.getBoundingClientRect()
    const abajo = window.innerHeight - r.bottom - 12, encima = r.top - 12
    const arriba = abajo < 200 && encima > abajo
    setCaja({ arriba, derecha: r.left + 320 > document.documentElement.clientWidth, alto: Math.max(Math.min(arriba ? encima : abajo, 264), 120) })
    setActiva(elegida)
  }
  const elegir = (v: string) => { onCambio(v); setCaja(null) }

  useEffect(() => { if (caja) lista.current?.children[activa]?.scrollIntoView({ block: 'nearest' }) }, [caja, activa])

  function teclas(e: KeyboardEvent) {
    if (!caja) { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); abrir() } return }
    if (e.key === 'Escape' || e.key === 'Tab') { setCaja(null); return }
    const ultima = todas.length - 1
    if (e.key === 'ArrowDown') setActiva(a => Math.min(a + 1, ultima))
    else if (e.key === 'ArrowUp') setActiva(a => Math.max(a - 1, 0))
    else if (e.key === 'Home') setActiva(0)
    else if (e.key === 'End') setActiva(ultima)
    else if (e.key === 'Enter' || e.key === ' ') elegir(todas[activa][0])
    else if (e.key.length === 1) {
      // Al escribir una letra salta a la siguiente opción que empieza por ella.
      const letra = e.key.toLowerCase()
      const orden = todas.map((_, n) => (activa + 1 + n) % todas.length)
      const n = orden.find(i => todas[i][1].toLowerCase().startsWith(letra))
      if (n !== undefined) setActiva(n)
    } else return
    e.preventDefault()
  }

  return <div className="pub-field fn-lista-campo">
    <span id={`${id}-etiqueta`}>{etiqueta}</span>
    <div className="fn-desplegable">
      <button ref={boton} type="button" role="combobox" aria-haspopup="listbox" aria-expanded={!!caja} aria-controls={`${id}-opciones`}
        aria-labelledby={`${id}-etiqueta ${id}-valor`} aria-activedescendant={caja ? `${id}-${activa}` : undefined}
        onClick={() => caja ? setCaja(null) : abrir()} onKeyDown={teclas} onBlur={() => setCaja(null)}>
        <span id={`${id}-valor`}>{todas[elegida][1]}</span><ChevronDown size={16} aria-hidden="true" />
      </button>
      {caja && <ul ref={lista} id={`${id}-opciones`} role="listbox" aria-labelledby={`${id}-etiqueta`} style={{ maxHeight: caja.alto }}
        className={`${caja.arriba ? 'arriba' : ''} ${caja.derecha ? 'derecha' : ''}`}
        // Evita que el botón pierda el foco (y se cierre la lista) al hacer clic o usar la barra.
        onMouseDown={e => e.preventDefault()}>
        {todas.map(([v, t], n) => <li key={v} id={`${id}-${n}`} role="option" aria-selected={n === elegida} className={n === activa ? 'activa' : ''}
          onMouseMove={() => setActiva(n)} onClick={() => elegir(v)}><span>{t}</span>{n === elegida && <Check size={14} aria-hidden="true" />}</li>)}
      </ul>}
    </div>
  </div>
}
