import { useMemo } from 'react'
import { NIV, NIVS } from '../../publico/niveles'
import type { Nivel } from '../../publico/niveles'
import { MED, TIPO } from '../datos'
import type { Datos, Inmueble, Medida } from '../datos'
import Buscador, { sugerirBarrios, sugerirInmuebles } from './Buscador'
import { LIMPIO } from './contexto'
import type { Filtros } from './contexto'

const uniq = (l: Inmueble[], k: 'loc') => [...new Set(l.map(i => i[k]))].sort((a, b) => a.localeCompare(b, 'es'))

export default function FiltrosUI({ d, f, setF }: { d: Datos; f: Filtros; setF: (f: Filtros) => void }) {
  const localidades = useMemo(() => uniq(d.inmuebles, 'loc'), [d])
  const sel = (k: keyof Omit<Filtros, 'niv'>, label: string, opts: [string, string][]) => <label className="pub-field">{label}
    <select value={f[k]} onChange={e => setF({ ...f, [k]: e.target.value })}><option value="">Todos</option>{opts.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select></label>
  const alternar = (n: Nivel) => { const s = f.niv.includes(n) ? f.niv.filter(x => x !== n) : [...f.niv, n]; setF({ ...f, niv: s.length ? s : [n] }) }
  return <div className="pub-card fn-filtros">
    <div className="pub-filters">
      {sel('loc', 'Localidad', localidades.map(x => [x, x]))}
      <Buscador id="buscar-barrio" etiqueta="Barrio" ejemplo="Todos" clase="fn-buscar-barrio" inmuebles={d.inmuebles} sugerir={sugerirBarrios} valor={f.barrio} onCambio={(barrio, foco) => setF({ ...f, barrio, foco })} />
      {sel('zona', 'Zona', d.plan.map(z => z.id_zona).sort().map(z => [z, `${z} · ${d.zonaPlan[z].nombre_zona}`]))}
      {sel('tipo', 'Amenaza', Object.entries(TIPO))}
      {sel('medida', 'Medida de la zona', (Object.keys(MED) as Medida[]).map(m => [m, MED[m][0]]))}
      <Buscador id="buscar-inmueble" etiqueta="Buscar inmueble" ejemplo="Código, dirección o barrio" inmuebles={d.inmuebles} sugerir={sugerirInmuebles} valor={f.q} onCambio={(q, foco) => setF({ ...f, q, foco })} />
    </div>
    <div className="fn-chips">{NIVS.map(n => <button type="button" key={n} className={`fn-chip n-${n} ${f.niv.includes(n) ? 'on' : ''}`} aria-pressed={f.niv.includes(n)} onClick={() => alternar(n)}>{NIV[n][0]}</button>)}
      <button type="button" className="fn-chip" onClick={() => setF({ ...LIMPIO, niv: [...NIVS], reinicio: f.reinicio + 1 })}>Limpiar filtros</button></div>
  </div>
}
