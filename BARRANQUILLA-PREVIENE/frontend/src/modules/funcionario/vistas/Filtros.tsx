import { useMemo } from 'react'
import { NIV, NIVS } from '../../publico/niveles'
import type { Nivel } from '../../publico/niveles'
import { MED, TIPO } from '../datos'
import type { Datos, Inmueble, Medida } from '../datos'
import Buscador, { sugerirInmuebles } from './Buscador'
import Lista from './Lista'
import BarriosModal from './BarriosModal'
import { LIMPIO } from './contexto'
import type { Filtros } from './contexto'

const uniq = (l: Inmueble[], k: 'loc' | 'b') => [...new Set(l.map(i => i[k]))].sort((a, b) => a.localeCompare(b, 'es'))

export default function FiltrosUI({ d, f, setF, onNivel, onInmueble }: { d: Datos; f: Filtros; setF: (f: Filtros) => void; onNivel?: (n: Nivel | null) => void; onInmueble?: (id: string) => void }) {
  const localidades = useMemo(() => uniq(d.inmuebles, 'loc'), [d])
  const barrios = useMemo(() => uniq(f.loc ? d.inmuebles.filter(i => i.loc === f.loc) : d.inmuebles, 'b'), [d, f.loc])
  const zonas = useMemo(() => d.plan
    .filter(z => (!f.loc || z.localidad === f.loc) && (!f.barrio || d.inmuebles.some(i => i.z === z.id_zona && i.b === f.barrio && (!f.loc || i.loc === f.loc))))
    .sort((a, b) => a.id_zona.localeCompare(b.id_zona, 'es')), [d, f.loc, f.barrio])
  const cambiar = (k: keyof Omit<Filtros, 'niv'>, valor: string) => {
    const siguiente = { ...f, foco: [], [k]: valor }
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
  const sel = (k: keyof Omit<Filtros, 'niv'>, label: string, opts: [string, string][]) =>
    <Lista etiqueta={label} valor={String(f[k])} opciones={opts} onCambio={v => cambiar(k, v)} />
  // Un solo nivel a la vez. Sin ninguno marcado se muestran todos, y así queda al volver a tocar el elegido.
  const elegido = f.niv.length === 1 ? f.niv[0] : null
  const alternar = (n: Nivel) => {
    const quitar = elegido === n
    setF({ ...f, niv: quitar ? [...NIVS] : [n] })
    onNivel?.(quitar ? null : n)
  }
  return <div className="pub-card fn-filtros">
    <div className="pub-filters">
      {sel('loc', 'Localidad', localidades.map(x => [x, x]))}
      {sel('barrio', 'Barrio', barrios.map(x => [x, x]))}
      {sel('zona', 'Zona de amenaza', zonas.map(z => [z.id_zona, `${z.id_zona} · ${z.nombre_zona}`]))}
      {sel('tipo', 'Tipo de amenaza', Object.entries(TIPO))}
      {sel('medida', 'Medida de la zona', (Object.keys(MED) as Medida[]).map(m => [m, MED[m][0]]))}
      <Buscador id="buscar-inmueble" etiqueta="Buscar inmueble" ejemplo="Código, dirección o barrio" inmuebles={d.inmuebles} sugerir={sugerirInmuebles} valor={f.q} onCambio={(q, foco) => { setF({ ...f, q, foco }); if (foco.length === 1) onInmueble?.(foco[0]) }} />
    </div>
    <div className="fn-chips">{NIVS.map(n => <button type="button" key={n} className={`fn-chip n-${n} ${elegido === n ? 'on' : ''}`} aria-pressed={elegido === n} onClick={() => alternar(n)}>{NIV[n][0]}</button>)}
      <button type="button" className="fn-chip" onClick={() => { setF({ ...LIMPIO, niv: [...NIVS], reinicio: f.reinicio + 1 }); onNivel?.(null) }}>Limpiar filtros</button>
      <BarriosModal /></div>
  </div>
}
