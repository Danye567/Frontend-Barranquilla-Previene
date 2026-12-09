import { useEffect, useMemo, useState } from 'react'
import datos from './data/publico.json'
import Banner from './Banner'
import MapaZonas from './MapaZonas'
import { NIV } from './niveles'
import type { Nivel } from './niveles'
import '@fontsource/montserrat/latin-400.css'
import '@fontsource/montserrat/latin-600.css'
import '@fontsource/montserrat/latin-700.css'
import '@fontsource/montserrat/latin-900.css'
import './publico.css'

type Amenaza = 'inundacion' | 'deslizamiento' | 'incendio_forestal'
type Zona = { id_zona: string; nombre_zona: string; tipo_amenaza: Amenaza; localidad: string; barrios: string; inmuebles_en_zona: number; riesgo_alto_o_critico: number | string; pct_alto_o_critico: number; nivel_zona: Nivel }
type Barrio = { barrio: string; localidad: string; inmuebles: number; riesgo_alto_o_critico: number | string; pct_alto_o_critico: number; zonas: string[] }
type Resumen = { id_zona: string; estacion: string; umbral_mm_h: number; horas_sobre_umbral: number; max_mm_h: number; primera_alerta: string | null }

const ZONAS = datos.zonas as unknown as Zona[]
const BARRIOS = datos.barrios as unknown as Barrio[]
const RESUMEN = datos.alertas.resumen as unknown as Resumen[]

const TIPO: Record<Amenaza, string> = { inundacion: 'Inundación', deslizamiento: 'Deslizamiento', incendio_forestal: 'Incendio de cobertura vegetal' }
const QUEHACER: Record<Amenaza, string[]> = {
  inundacion: ['Conozca la ruta de evacuación y el punto de encuentro de su barrio.', 'Mantenga documentos, medicinas y objetos de valor en un lugar alto.', 'Con lluvia fuerte aléjese del cauce y no cruce corrientes de agua.', 'Mantenga limpio el frente de su vivienda: sin basura que tape sumideros o caños.', 'En emergencia llame a la línea 123.'],
  deslizamiento: ['Revise grietas nuevas en pisos, paredes o el terreno y repórtelas.', 'No excave, corte ni sobrecargue la ladera; desvíe las aguas lluvias lejos del talud.', 'Si ve agua turbia, árboles inclinados o escucha ruidos del terreno, evacúe de inmediato.', 'Conozca la ruta de evacuación y el punto de encuentro.', 'En emergencia llame a la línea 123.'],
  incendio_forestal: ['No haga quemas ni arroje colillas o vidrios en lotes con vegetación.', 'Mantenga limpio el lote y el contorno de la vivienda de maleza seca.', 'Conozca la ruta de salida; evite zonas con humo.', 'Reporte focos de fuego de inmediato.', 'En emergencia llame a la línea 123 (Bomberos).'],
}
const zinfo: Record<string, Zona> = Object.fromEntries(ZONAS.map(z => [z.id_zona, z]))

const Badge = ({ n }: { n: Nivel }) => <span className={`pub-badge n-${n}`}>{NIV[n][0]}</span>

function VistaMapa() {
  const [sel, setSel] = useState<string | null>(null)
  const z = sel ? zinfo[sel] : null
  return <>
    <div className="pub-grid">
      <MapaZonas selected={sel} onSelect={id => setSel(id || null)} />
      <div className="pub-side">
        {z && <div className="pub-card"><h2>{z.id_zona} · {z.nombre_zona}</h2>
          <p><Badge n={z.nivel_zona} /> {TIPO[z.tipo_amenaza]} · {z.localidad}<br />Barrios: {z.barrios}<br />Viviendas con riesgo alto o crítico: <b>{z.riesgo_alto_o_critico}</b> de {z.inmuebles_en_zona}</p>
          <p><b>Qué hacer:</b></p><ul>{QUEHACER[z.tipo_amenaza].map(t => <li key={t}>{t}</li>)}</ul></div>}
        <div className="pub-card"><h2>Zonas de amenaza</h2>
          <div className="pub-table-wrap pub-zonas"><table><thead><tr><th>Zona</th><th>Nivel</th><th className="num">% alto/crít.</th></tr></thead><tbody>
            {ZONAS.map(r => <tr key={r.id_zona} className={`click ${sel === r.id_zona ? 'on' : ''}`} tabIndex={0} onClick={() => setSel(r.id_zona)} onKeyDown={e => { if (e.key === 'Enter') setSel(r.id_zona) }}><td><b>{r.id_zona}</b> {r.nombre_zona}<div className="pub-muted">{TIPO[r.tipo_amenaza]} · {r.barrios}</div></td><td><Badge n={r.nivel_zona} /></td><td className="num">{r.pct_alto_o_critico}%</td></tr>)}
          </tbody></table></div></div>
      </div>
    </div>
  </>
}

function VistaBarrios() {
  const [q, setQ] = useState('')
  const filas = useMemo(() => BARRIOS.filter(b => b.barrio.toLowerCase().includes(q.toLowerCase())).sort((a, b) => b.pct_alto_o_critico - a.pct_alto_o_critico), [q])
  return <div className="pub-card"><h2>Riesgo por barrio</h2>
    <label className="pub-field">Buscar barrio<input type="text" value={q} onChange={e => setQ(e.target.value)} placeholder="Ej. Rebolo" /></label>
    <div className="pub-table-wrap"><table><thead><tr><th>Barrio</th><th>Localidad</th><th>Zonas</th><th className="num">Viviendas en zona de amenaza</th><th className="num">Con riesgo alto/crítico</th><th className="num">%</th></tr></thead><tbody>
      {filas.map(b => <tr key={b.barrio}><td><b>{b.barrio}</b></td><td>{b.localidad}</td><td>{b.zonas.join(', ')}</td><td className="num">{b.inmuebles}</td><td className="num">{b.riesgo_alto_o_critico}</td><td className="num">{b.pct_alto_o_critico}%</td></tr>)}
      {!filas.length && <tr><td colSpan={6} className="pub-muted">No se encontraron barrios.</td></tr>}
    </tbody></table></div></div>
}

function VistaAlertas() {
  const [id, setId] = useState(RESUMEN[0].id_zona)
  const [mm, setMm] = useState(22)
  const r = RESUMEN.find(x => x.id_zona === id) ?? RESUMEN[0]
  const over = mm >= r.umbral_mm_h
  return <>
    <div className="pub-card"><h2>Alerta temprana por lluvia · septiembre 2026</h2>
      <p>Cuando la lluvia en una hora (mm/h) supera el <b>umbral de la zona</b>, se dispara una alerta general. Estaciones pluviométricas → zonas que cubren.</p>
      <div className="pub-table-wrap"><table><thead><tr><th>Zona</th><th>Estación</th><th className="num">Umbral mm/h</th><th className="num">Máx. observada</th><th className="num">Horas sobre umbral</th><th>Primera alerta</th></tr></thead><tbody>
        {RESUMEN.map(x => <tr key={x.id_zona}><td><b>{x.id_zona}</b> {zinfo[x.id_zona]?.nombre_zona}</td><td>{x.estacion}</td><td className="num">{x.umbral_mm_h}</td><td className="num">{x.max_mm_h}</td><td className="num">{x.horas_sobre_umbral ? <b className="pub-crit">{x.horas_sobre_umbral}</b> : 0}</td><td>{x.primera_alerta ?? '—'}</td></tr>)}
      </tbody></table></div></div>
    <div className="pub-card"><h2>Probar una alerta</h2>
      <div className="pub-filters">
        <label className="pub-field">Zona<select value={id} onChange={e => setId(e.target.value)}>{RESUMEN.map(x => <option key={x.id_zona} value={x.id_zona}>{x.id_zona} · {zinfo[x.id_zona]?.nombre_zona}</option>)}</select></label>
        <label className="pub-field">Lluvia observada (mm/h)<input type="range" min={0} max={60} value={mm} onChange={e => setMm(+e.target.value)} /></label>
        <b>{mm} mm/h (umbral {r.umbral_mm_h})</b>
      </div>
      {over ? <div className="pub-note pub-note-crit"><b>ALERTA en {id}:</b> la lluvia supera el umbral. Se recomienda alejarse del cauce/ladera y activar el plan de contingencia.</div>
        : <div className="pub-note pub-note-ok">Sin alerta: lluvia por debajo del umbral ({r.umbral_mm_h} mm/h).</div>}
    </div>
  </>
}

function VistaQueHacer() {
  return <div className="pub-two">{(Object.keys(QUEHACER) as Amenaza[]).map(t => <div className="pub-card" key={t}><h2>{TIPO[t]}</h2><ul>{QUEHACER[t].map(x => <li key={x}>{x}</li>)}</ul></div>)}</div>
}

function VistaInicio() {
  const criticas = ZONAS.filter(z => z.nivel_zona === 'critico' || z.nivel_zona === 'alto').length
  const accesos = [
    ['#mapa-zonas', 'Mapa de zonas', `Mira en el mapa las ${ZONAS.length} zonas de amenaza de la ciudad y qué hacer en cada una.`],
    ['#barrios', 'Barrios', `Busca tu barrio entre ${BARRIOS.length} y conoce el riesgo de tu sector.`],
    ['#alertas-lluvia', 'Alertas de lluvia', 'Revisa cuándo la lluvia supera el umbral de cada zona y prueba una alerta.'],
    ['#que-hacer', '¿Qué hacer?', 'Qué hacer ante inundaciones, deslizamientos e incendios de cobertura vegetal.'],
  ]
  return <>
    <Banner className="pub-banner" href="#mapa-zonas" etiqueta="Explorar el mapa de zonas" />
    <div className="pub-bienvenida"><span className="pub-etiqueta">Prevenir es de todos</span><h2>Saber qué hacer te protege</h2>
      <p>Consulta las {ZONAS.length} zonas de amenaza de la ciudad: {criticas === 1 ? '1 tiene' : `${criticas} tienen`} riesgo alto o crítico. Mostramos solo datos por zona o barrio, nunca de hogares ni viviendas.</p>
      <a className="pub-emergencia" href="tel:123">Emergencias 123</a></div>
    <div className="pub-inicio">{accesos.map(([href, t, d]) => <a key={href} href={href} className="pub-acceso"><h2>{t}</h2><p>{d}</p><span>Ver</span></a>)}</div>
  </>
}

export default function PublicoPanel({ tab }: { tab: string }) {
  useEffect(() => { window.scrollTo(0, 0) }, [tab])
    return <div className="pub-panel">{tab === 'inicio' ? <VistaInicio /> : tab === 'barrios' ? <VistaBarrios /> : tab === 'alertas-lluvia' ? <VistaAlertas /> : tab === 'que-hacer' ? <VistaQueHacer /> : <VistaMapa />}</div>
}
