// Filtros del mapa público. Trabajan por zona, porque la vista pública solo tiene totales por zona (R8).
import Lista from '../funcionario/vistas/Lista'
import BarriosModal from '../funcionario/vistas/BarriosModal'
import '../funcionario/funcionario.css'
import './FiltrosZonas.css'
import type { Zona } from './datos'

// Los mismos elementos de la leyenda del mapa.
export type Capa = 'alta' | 'media' | 'cauce'
export type Filtros = { loc: string; barrio: string; zona: string; tipo: string; capa: Capa | null }
export const SIN_FILTROS: Filtros = { loc: '', barrio: '', zona: '', tipo: '', capa: null }

const TIPOS: [string, string][] = [['inundacion', 'Inundación'], ['deslizamiento', 'Deslizamiento'], ['incendio_forestal', 'Incendio de cobertura vegetal']]
// [capa, texto, color del botón elegido, color del texto]
const CAPAS: [Capa, string, string, string][] = [['alta', 'Amenaza alta', '#b3261e', '#fff'], ['media', 'Amenaza media', '#f2b705', '#222'], ['cauce', 'Cauce', '#2a7fc1', '#fff']]

const barriosDe = (z: Zona) => z.barrios.split(',').map(b => b.trim()).filter(Boolean)
const unicos = (l: string[]) => [...new Set(l)].sort((a, b) => a.localeCompare(b, 'es'))

// Todas las zonas tienen amenaza alta y media; solo algunas tienen cauce.
export const filtrar = (zonas: Zona[], f: Filtros, conCauce: Set<string>) => zonas.filter(z =>
  (!f.loc || z.localidad === f.loc) && (!f.barrio || barriosDe(z).includes(f.barrio)) && (!f.zona || z.id_zona === f.zona)
  && (!f.tipo || z.tipo_amenaza === f.tipo) && (f.capa !== 'cauce' || conCauce.has(z.id_zona)))

export default function FiltrosZonas({ zonas, f, setF }: { zonas: Zona[]; f: Filtros; setF: (f: Filtros) => void }) {
  const enLocalidad = f.loc ? zonas.filter(z => z.localidad === f.loc) : zonas
  const opciones = (l: string[]) => l.map(x => [x, x] as [string, string])
  const barrios = unicos(enLocalidad.flatMap(barriosDe))
  const lista = enLocalidad.filter(z => !f.barrio || barriosDe(z).includes(f.barrio)).sort((a, b) => a.id_zona.localeCompare(b.id_zona))

  // Igual que en el panel de oficina: localidad, barrio y zona se mantienen coherentes entre sí.
  function cambiar(k: 'loc' | 'barrio' | 'zona' | 'tipo', valor: string) {
    const s: Filtros = { ...f, [k]: valor }
    if (k === 'loc' && valor) {
      if (s.barrio && !zonas.some(z => z.localidad === valor && barriosDe(z).includes(s.barrio))) s.barrio = ''
      if (s.zona && !zonas.some(z => z.id_zona === s.zona && z.localidad === valor)) s.zona = ''
    }
    if (k === 'barrio' && valor) {
      const z = zonas.find(x => barriosDe(x).includes(valor))
      if (z) s.loc = z.localidad
      if (s.zona && !zonas.some(x => x.id_zona === s.zona && barriosDe(x).includes(valor))) s.zona = ''
    }
    if (k === 'zona' && valor) {
      const z = zonas.find(x => x.id_zona === valor)
      if (z) { s.loc = z.localidad; if (s.barrio && !barriosDe(z).includes(s.barrio)) s.barrio = '' }
    }
    setF(s)
  }

  return <div className="pub-card fn-filtros">
    <div className="pub-filters">
      <Lista etiqueta="Localidad" valor={f.loc} opciones={opciones(unicos(zonas.map(z => z.localidad)))} onCambio={v => cambiar('loc', v)} />
      <Lista etiqueta="Barrio" valor={f.barrio} opciones={opciones(barrios)} onCambio={v => cambiar('barrio', v)} />
      <Lista etiqueta="Zona de amenaza" valor={f.zona} opciones={lista.map(z => [z.id_zona, `${z.id_zona} · ${z.nombre_zona}`])} onCambio={v => cambiar('zona', v)} />
      <Lista etiqueta="Tipo de amenaza" valor={f.tipo} opciones={TIPOS} onCambio={v => cambiar('tipo', v)} />
    </div>
    <div className="fn-chips fn-capas">{CAPAS.map(([c, texto, fondo, tinta]) => <button type="button" key={c} className={`fn-chip ${f.capa === c ? 'on' : ''}`} aria-pressed={f.capa === c}
      style={f.capa === c ? { background: fondo, color: tinta } : undefined} onClick={() => setF({ ...f, capa: f.capa === c ? null : c })}>{texto}</button>)}
      <button type="button" className="fn-chip" onClick={() => setF(SIN_FILTROS)}>Limpiar filtros</button>
      <BarriosModal /></div>
  </div>
}
