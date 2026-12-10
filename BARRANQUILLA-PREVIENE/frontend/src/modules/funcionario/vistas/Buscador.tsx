// Buscadores con sugerencias mientras se escribe: el de inmueble (barrios, códigos y direcciones) y el de barrio.
import { useState } from 'react'
import type { KeyboardEvent } from 'react'
import { Search } from 'lucide-react'
import type { Inmueble } from '../datos'
import { sinTildes } from './contexto'

// "ids" son los inmuebles a los que el mapa se acerca al elegir la sugerencia.
export type Sugerencia = { texto: string; detalle: string; ids: string[] }

export function sugerirBarrios(inmuebles: Inmueble[], q: string, max = 8): Sugerencia[] {
  const buscado = sinTildes(q.trim())
  if (!buscado) return []
  const porBarrio = new Map<string, string[]>()
  for (const i of inmuebles) if (sinTildes(i.b).includes(buscado)) porBarrio.set(i.b, [...(porBarrio.get(i.b) ?? []), i.id])
  return [...porBarrio].slice(0, max).map(([b, ids]) => ({ texto: b, detalle: `${ids.length} inmuebles`, ids }))
}

export function sugerirInmuebles(inmuebles: Inmueble[], q: string): Sugerencia[] {
  const buscado = sinTildes(q.trim())
  if (!buscado) return []
  const coincide = (t: string) => sinTildes(t).includes(buscado)
  const barrios = sugerirBarrios(inmuebles, q, 4)
  const codigos = inmuebles.filter(i => coincide(i.id)).slice(0, 4).map(i => ({ texto: i.id, detalle: i.b, ids: [i.id] }))
  const direcciones = inmuebles.filter(i => coincide(i.dir)).slice(0, 4).map(i => ({ texto: i.dir, detalle: `${i.id} · ${i.b}`, ids: [i.id] }))
  return [...barrios, ...codigos, ...direcciones].slice(0, 8)
}

type Props = { id: string; etiqueta: string; ejemplo: string; clase?: string; inmuebles: Inmueble[]; sugerir: (inmuebles: Inmueble[], q: string) => Sugerencia[]; valor: string; onCambio: (q: string, foco: string[]) => void }

export default function Buscador({ id, etiqueta, ejemplo, clase = '', inmuebles, sugerir, valor, onCambio }: Props) {
  const [abierto, setAbierto] = useState(false)
  const [activa, setActiva] = useState(-1)
  const opciones = abierto ? sugerir(inmuebles, valor) : []
  const elegir = (o: Sugerencia) => { onCambio(o.texto, o.ids); setAbierto(false); setActiva(-1) }

  function teclas(e: KeyboardEvent) {
    if (e.key === 'Escape') { setAbierto(false); return }
    if (!opciones.length) return
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      setActiva(a => e.key === 'ArrowDown' ? (a + 1) % opciones.length : (a <= 0 ? opciones.length : a) - 1)
    } else if (e.key === 'Enter') { e.preventDefault(); elegir(opciones[activa] ?? opciones[0]) }
  }

  return <div className={`pub-field fn-buscar ${clase}`}>
    <label htmlFor={id}>{etiqueta}</label>
    <span><Search size={16} aria-hidden="true" />
      <input id={id} type="search" autoComplete="off" role="combobox" aria-expanded={opciones.length > 0} aria-controls={`${id}-sugerencias`} aria-activedescendant={opciones[activa] ? `${id}-sugerencia-${activa}` : undefined}
        value={valor} placeholder={ejemplo} onKeyDown={teclas} onBlur={() => setAbierto(false)}
        onChange={e => { onCambio(e.target.value, []); setAbierto(true); setActiva(-1) }} />
      {abierto && valor.trim() !== '' && opciones.length === 0 && <p role="status" className="fn-sugerencias fn-sin-resultado">No se ha encontrado el resultado</p>}
      {opciones.length > 0 && <ul id={`${id}-sugerencias`} role="listbox" className="fn-sugerencias">{opciones.map((o, n) =>
        // onMouseDown evita que la casilla pierda el foco antes de registrar el clic.
        <li key={o.texto + o.detalle} id={`${id}-sugerencia-${n}`} role="option" aria-selected={n === activa} onMouseDown={e => e.preventDefault()} onClick={() => elegir(o)}><b>{o.texto}</b><small>{o.detalle}</small></li>)}</ul>}
    </span>
  </div>
}
