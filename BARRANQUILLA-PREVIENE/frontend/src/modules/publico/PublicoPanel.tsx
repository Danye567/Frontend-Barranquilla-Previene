import { useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import Banner from './Banner'
import MapaZonas from './MapaZonas'
import ZonasAmenaza from './ZonasAmenaza'
import FiltrosZonas, { filtrar, SIN_FILTROS } from './FiltrosZonas'
import AlertasLluvia from '../alertas/AlertasLluvia'
import { QUEHACER } from '../alertas/acciones'
import { usePublico } from './datos'
import type { Amenaza, Barrio, DatosPublicos, MedidaZona } from './datos'
import '@fontsource/montserrat/latin-400.css'
import '@fontsource/montserrat/latin-600.css'
import '@fontsource/montserrat/latin-700.css'
import '@fontsource/montserrat/latin-900.css'
import './publico.css'

const TIPO: Record<Amenaza, string> = { inundacion: 'Inundación', deslizamiento: 'Deslizamiento', incendio_forestal: 'Incendio de cobertura vegetal' }
const MEDIDA: Record<MedidaZona, string> = { reubicar: 'Reubicación asistida', mitigar: 'Obras de mitigación', vigilar: 'Vigilancia y control', comunicar: 'Información a las familias' }
// Cifras pequeñas por barrio: el servidor no las envía para que no se pueda adivinar de qué casa se trata.
const cifra = (v: number | null, minimo: number) => (v === null ? `menos de ${minimo}` : v)

function VistaMapa({ d }: { d: DatosPublicos }) {
  const [sel, setSel] = useState<string | null>(null)
  const [ancho, setAncho] = useState(false)
  const [f, setF] = useState(SIN_FILTROS)
  const conCauce = useMemo(() => new Set(d.features.filter(x => x.properties.elemento === 'cauce').map(x => x.properties.id_zona)), [d])
  const visibles = useMemo(() => filtrar(d.zonas, f, conCauce), [d, f, conCauce])
  // Una zona que los filtros ocultan deja de estar elegida.
  const z = sel ? visibles.find(x => x.id_zona === sel) : null
  const ids = useMemo(() => visibles.length === d.zonas.length ? null : visibles.map(x => x.id_zona), [d, visibles])
  return <>
    <FiltrosZonas zonas={d.zonas} f={f} setF={x => { setF(x); setSel(null) }} />
    <div className={`pub-grid ${ancho ? 'fn-ancho' : ''}`}>
      <MapaZonas ancho={ancho} onAncho={() => setAncho(v => !v)} features={d.features} visibles={ids} capa={f.capa} selected={z ? z.id_zona : null} onSelect={id => setSel(id || null)} />
      <div className="pub-side">
        {z && <div className="pub-card"><h2>{z.id_zona} · {z.nombre_zona}</h2>
          <p>{TIPO[z.tipo_amenaza]} · {z.localidad}<br />Barrios: {z.barrios}<br />Viviendas con riesgo alto o crítico: <b>{z.total_criticos + z.total_altos}</b> de {z.total_inmuebles}
            {z.orden && z.medida && <><br />Prioridad en el plan: <b>#{z.orden}</b> · {MEDIDA[z.medida]}</>}</p>
          <p><b>Qué hacer:</b></p><ul>{QUEHACER[z.tipo_amenaza].map(t => <li key={t}>{t}</li>)}</ul></div>}
        <ZonasAmenaza zonas={visibles} seleccion={sel} onElegir={setSel} />
      </div>
    </div>
  </>
}

export function VistaBarrios({ d }: { d: DatosPublicos }) {
  const [q, setQ] = useState('')
  const filas = useMemo(() => d.barrios.filter((b: Barrio) => b.barrio.toLowerCase().includes(q.toLowerCase())).sort((a, b) => (b.pct_alto_o_critico ?? -1) - (a.pct_alto_o_critico ?? -1)), [d, q])
  return <div className="pub-card"><h2>Riesgo por barrio</h2>
    <label className="pub-field">Buscar barrio<input type="text" value={q} onChange={e => setQ(e.target.value)} placeholder="Ej. Rebolo" /></label>
    <div className="pub-table-wrap"><table><thead><tr><th>Barrio</th><th>Localidad</th><th>Zonas</th><th className="num">Viviendas en zona de amenaza</th><th className="num">Con riesgo alto/crítico</th><th className="num">%</th></tr></thead><tbody>
      {filas.map(b => <tr key={`${b.barrio}-${b.localidad}`}><td><b>{b.barrio}</b></td><td>{b.localidad}</td><td>{b.zonas.join(', ')}</td><td className="num">{b.total_inmuebles}</td><td className="num">{cifra(b.total_alto_o_critico, d.minimo)}</td><td className="num">{b.pct_alto_o_critico === null ? '—' : `${b.pct_alto_o_critico}%`}</td></tr>)}
      {!filas.length && <tr><td colSpan={6} className="pub-muted">No se encontraron barrios.</td></tr>}
    </tbody></table></div>
    <p className="pub-muted">Solo se muestran totales por barrio. Si un barrio tiene menos de {d.minimo} viviendas en riesgo alto o crítico, no se publica la cifra exacta.</p></div>
}

function VistaInicio({ d }: { d: DatosPublicos | null }) {
  const zonas = d?.zonas.length ?? 14
  const criticas = d ? d.zonas.filter(z => z.total_criticos > 0).length : null
  const accesos = [
    ['#mapa-zonas', 'Mapa de zonas', `Mira en el mapa las ${zonas} zonas de amenaza de la ciudad y qué hacer en cada una.`],
    ['#barrios', 'Barrios', `Busca tu barrio${d ? ` entre ${d.barrios.length}` : ''} y conoce el riesgo de tu sector.`],
    ['#alertas-lluvia', 'Alertas', 'Busca tu zona, conoce su umbral de lluvia y qué hacer antes de una alerta y cuando llegue.'],
  ]
  return <>
    <Banner className="pub-banner" href="#mapa-zonas" etiqueta="Explorar el mapa de zonas" />
    <div className="pub-bienvenida"><span className="pub-etiqueta">Prevenir es de todos</span><h2>Saber qué hacer te protege</h2>
      <p>Consulta las {zonas} zonas de amenaza de la ciudad{criticas !== null ? `: ${criticas === 1 ? '1 tiene' : `${criticas} tienen`} viviendas en riesgo crítico` : ''}. Mostramos solo datos por zona o barrio, nunca de hogares ni viviendas.</p>
      <a className="pub-emergencia" href="tel:123">Emergencias 123</a></div>
    <div className="pub-inicio">{accesos.map(([href, t, txt]) => <a key={href} href={href} className="pub-acceso"><h2>{t}</h2><p>{txt}</p><span>Ver</span></a>)}</div>
  </>
}

export default function PublicoPanel({ tab }: { tab: string }) {
  const { datos: d, error } = usePublico()
  useEffect(() => { window.scrollTo(0, 0) }, [tab])
  const necesita = (vista: (d: DatosPublicos) => ReactNode) =>
    error ? <div className="pub-card" role="alert"><p>No se pudieron cargar los datos. Intente de nuevo en unos minutos.</p></div>
      : d ? vista(d) : <p role="status">Cargando datos…</p>
  return <div className="pub-panel">{tab === 'inicio' ? <VistaInicio d={d} /> : tab === 'barrios' ? necesita(x => <VistaBarrios d={x} />) : tab === 'alertas-lluvia' || tab === 'que-hacer' ? <AlertasLluvia /> : necesita(x => <VistaMapa d={x} />)}</div>
}
