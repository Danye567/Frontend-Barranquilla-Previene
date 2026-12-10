import { useMemo } from 'react'
import { NIV, NIVS } from '../../publico/niveles'
import type { Nivel } from '../../publico/niveles'
import { MED, TIPO } from '../datos'
import type { Datos, Inmueble, Medida } from '../datos'
import { LIMPIO } from './contexto'
import type { Filtros } from './contexto'

const uniq = (l: Inmueble[], k: 'loc' | 'b') => [...new Set(l.map(i => i[k]))].sort((a, b) => a.localeCompare(b, 'es'))

export default function FiltrosUI({ d, f, setF }: { d: Datos; f: Filtros; setF: (f: Filtros) => void }) {
  const localidades = useMemo(() => uniq(d.inmuebles, 'loc'), [d])
  const barrios = useMemo(() => uniq(f.loc ? d.inmuebles.filter(i => i.loc === f.loc) : d.inmuebles, 'b'), [d, f.loc])
  const cambiar = (k: keyof Omit<Filtros, 'niv'>, valor: string) => {
    const siguiente = { ...f, [k]: valor }
    if (k === 'loc' && valor) {
      if (siguiente.barrio && !d.inmuebles.some(i => i.loc === valor && i.b === siguiente.barrio)) siguiente.barrio = ''
      if (siguiente.zona && d.zonaPlan[siguiente.zona]?.localidad !== valor) siguiente.zona = ''
    }
    if (k === 'barrio' && valor) {
      const inmueble = d.inmuebles.find(i => i.b === valor)
      if (inmueble) siguiente.loc = inmueble.loc
      if (siguiente.zona && !d.inmuebles.some(i => i.b === valor && i.z === siguiente.zona)) siguiente.zona = ''
    }
    if (k === 'zona' && valor) {
      const zona = d.zonaPlan[valor]
      if (zona) siguiente.loc = zona.localidad
      if (siguiente.barrio && !d.inmuebles.some(i => i.b === siguiente.barrio && i.z === valor)) siguiente.barrio = ''
    }
    setF(siguiente)
  }
  const sel = (k: keyof Omit<Filtros, 'niv'>, label: string, opts: [string, string][]) => <label className="pub-field">{label}
    <select value={f[k]} onChange={e => cambiar(k, e.target.value)}><option value="">Todos</option>{opts.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select></label>
  const alternar = (n: Nivel) => { const s = f.niv.includes(n) ? f.niv.filter(x => x !== n) : [...f.niv, n]; setF({ ...f, niv: s.length ? s : [n] }) }
  return <div className="pub-card fn-filtros">
    <div className="pub-filters">
      {sel('loc', 'Localidad', localidades.map(x => [x, x]))}
      {sel('barrio', 'Barrio', barrios.map(x => [x, x]))}
      {sel('zona', 'Zona de amenaza', d.plan.map(z => z.id_zona).sort().map(z => [z, `${z} · ${d.zonaPlan[z].nombre_zona}`]))}
      {sel('tipo', 'Tipo de amenaza', Object.entries(TIPO))}
      {sel('medida', 'Medida de la zona', (Object.keys(MED) as Medida[]).map(m => [m, MED[m][0]]))}
    </div>
    <div className="fn-chips">{NIVS.map(n => <button type="button" key={n} className={`fn-chip n-${n} ${f.niv.includes(n) ? 'on' : ''}`} aria-pressed={f.niv.includes(n)} onClick={() => alternar(n)}>{NIV[n][0]}</button>)}
      <button type="button" className="fn-chip" onClick={() => setF({ ...LIMPIO, niv: [...NIVS] })}>Limpiar filtros</button></div>
  </div>
}
