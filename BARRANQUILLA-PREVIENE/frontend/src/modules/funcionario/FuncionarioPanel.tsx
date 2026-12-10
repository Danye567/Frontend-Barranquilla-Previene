import { useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import MapaInmuebles from './MapaInmuebles'
import PublicoPanel from '../publico/PublicoPanel'
import { NIV, NIVS } from '../publico/niveles'
import type { Nivel } from '../publico/niveles'
import { MED, QUEHACER, TIPO, fmt, useDatos } from './datos'
import type { Datos, GrupoNivel, Inmueble, Medida } from './datos'
import './funcionario.css'

type Filtros = { loc: string; barrio: string; zona: string; tipo: string; medida: string; niv: Nivel[] }
const LIMPIO: Filtros = { loc: '', barrio: '', zona: '', tipo: '', medida: '', niv: [...NIVS] }
const uniq = (l: Inmueble[], k: 'loc' | 'b') => [...new Set(l.map(i => i[k]))].sort((a, b) => a.localeCompare(b, 'es'))
const irA = (hash: string) => { window.location.hash = hash }
// Primera frase de la explicación, para la columna "Principal causa" de la lista.
const causa = (x: string) => x.split('. ')[0].replace(/\.$/, '') || '—'

const Badge = ({ n }: { n: Nivel }) => <span className={`pub-badge n-${n}`}>{NIV[n][0]}</span>
const Kpi = ({ v, l, c = '' }: { v: ReactNode; l: string; c?: string }) => <div className={`fn-kpi ${c}`}><b>{v}</b><span>{l}</span></div>
const Barra = ({ pct, color = 'var(--blue)' }: { pct: number; color?: string }) => <div className="fn-bar"><i style={{ width: `${Math.max(0, Math.min(100, pct))}%`, background: color }} /></div>

function FiltrosUI({ d, f, setF }: { d: Datos; f: Filtros; setF: (f: Filtros) => void }) {
  const localidades = useMemo(() => uniq(d.inmuebles, 'loc'), [d])
  const barrios = useMemo(() => uniq(d.inmuebles, 'b'), [d])
  const sel = (k: keyof Omit<Filtros, 'niv'>, label: string, opts: [string, string][]) => <label className="pub-field">{label}
    <select value={f[k]} onChange={e => setF({ ...f, [k]: e.target.value })}><option value="">Todos</option>{opts.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select></label>
  const alternar = (n: Nivel) => { const s = f.niv.includes(n) ? f.niv.filter(x => x !== n) : [...f.niv, n]; setF({ ...f, niv: s.length ? s : [n] }) }
  return <div className="pub-card fn-filtros">
    <div className="pub-filters">
      {sel('loc', 'Localidad', localidades.map(x => [x, x]))}
      {sel('barrio', 'Barrio', barrios.map(x => [x, x]))}
      {sel('zona', 'Zona', d.plan.map(z => z.id_zona).sort().map(z => [z, `${z} · ${d.zonaPlan[z].nombre_zona}`]))}
      {sel('tipo', 'Amenaza', Object.entries(TIPO))}
      {sel('medida', 'Medida de la zona', (Object.keys(MED) as Medida[]).map(m => [m, MED[m][0]]))}
    </div>
    <div className="fn-chips">{NIVS.map(n => <button type="button" key={n} className={`fn-chip n-${n} ${f.niv.includes(n) ? 'on' : ''}`} aria-pressed={f.niv.includes(n)} onClick={() => alternar(n)}>{NIV[n][0]}</button>)}
      <button type="button" className="fn-chip" onClick={() => setF({ ...LIMPIO, niv: [...NIVS] })}>Limpiar filtros</button></div>
  </div>
}

function Factores({ i }: { i: Inmueble }) {
  const fila = (l: string, v: number | null, c: string) => <div className="fn-row" key={l}><span>{l}</span><Barra pct={(v ?? 0) * 100} color={c} /><span className="v">{v === null ? 'No aplica' : v.toFixed(2)}</span></div>
  return <>{fila('Amenaza', i.A, '#2a7fc1')}{fila('Vulnerabilidad física', i.VF, '#8a5cc7')}{fila('Vulnerabilidad social', i.VS, '#c75c9b')}{fila('Exposición', i.E, '#d9680b')}</>
}

function Detalle({ d, i, onFicha }: { d: Datos; i: Inmueble | undefined; onFicha: (id: string) => void }) {
  if (!i) return <div className="pub-card"><h2>Detalle del inmueble</h2><p className="pub-muted">Haga clic en un punto del mapa o en una fila de la lista para ver por qué tiene ese puntaje y qué medida se recomienda.</p></div>
  const z = d.zonaPlan[i.z]
  return <div className="pub-card">
    <div className="fn-head"><div className="fn-big" style={{ color: NIV[i.n][1] }}>{Math.round(i.p)}</div>
      <div><div><Badge n={i.n} /> <span className="pub-muted">posición #{i.pos} de {d.inmuebles.length}</span></div><b>{i.id}</b> · {i.dir}<div className="pub-muted">{i.b} · {i.loc} · {i.z} {z?.nombre_zona}</div></div></div>
    <h3>Por qué tiene este puntaje</h3>
    <p>{i.x || 'Sin explicación guardada.'}</p>
    <h3>Factores del modelo (0–1)</h3><Factores i={i} />
    <p className="pub-muted">Riesgo = Amenaza × (0,5·VF + 0,5·VS) × Exposición. Si la vulnerabilidad social no aplica, se usa solo la física.</p>
    {i.m && <><h3>Medida de su zona</h3><p><span className="fn-pill">{MED[i.m][0]}</span> {z?.justificacion ?? MED[i.m][1]}</p></>}
    <p>{i.per} persona(s) en {i.hog} hogar(es): {i.men} menor(es) de 5 · {i.may} mayor(es) · {i.dis} con discapacidad</p>
    {i.nuevo && <span className="fn-pill w">Construcción sin visita técnica</span>} {i.est && <span className="fn-pill w">Puntaje incompleto: falta un dato</span>}
    <p style={{ marginTop: 10 }}><button type="button" className="fn-btn" onClick={() => onFicha(i.id)}>Ficha para la familia (imprimible)</button></p>
  </div>
}

function Ficha({ d, i, onCerrar }: { d: Datos; i: Inmueble; onCerrar: () => void }) {
  const z = d.zonaPlan[i.z]
  const msg: Record<Medida, string> = {
    reubicar: 'Su vivienda está en un sitio donde el riesgo no puede reducirse con obras razonables. Un equipo de Gestión del Riesgo lo contactará para explicarle el proceso de reubicación asistida.',
    mitigar: 'Se priorizarán obras de reducción del riesgo en su sector. Un funcionario programará una visita técnica.',
    vigilar: 'Su sector está en seguimiento. Evite ampliar o construir sin concepto técnico y reporte cualquier cambio en el terreno.',
    comunicar: 'Su nivel de riesgo es bajo, pero es importante conocer las rutas de evacuación y los canales de alerta.',
  }
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onCerrar() }; window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k) }, [onCerrar])
  return <div className="fn-ficha-fondo" role="dialog" aria-modal="true" aria-label="Ficha de prevención del hogar"><div className="fn-ficha">
    <div className="fn-noprint fn-ficha-acc"><button type="button" className="fn-btn" onClick={() => window.print()}>Imprimir</button> <button type="button" className="fn-btn sec" onClick={onCerrar}>Cerrar</button></div>
    <h1>Ficha de prevención del hogar</h1><p className="pub-muted">Alcaldía de Barranquilla · Oficina de Gestión del Riesgo</p><hr />
    <p><b>Inmueble:</b> {i.id} · {i.dir} · {i.b}<br /><b>Zona:</b> {i.z} {z?.nombre_zona}<br /><b>Amenaza:</b> {TIPO[i.t]}</p>
    <p style={{ fontSize: 20 }}>Nivel de riesgo: <Badge n={i.n} /> <b>{Math.round(i.p)}/100</b></p>
    <h3>¿Por qué?</h3><p>{i.x}</p>
    {i.m && <><h3>¿Qué haremos?</h3><p>{msg[i.m]}</p></>}
    <h3>¿Qué puede hacer usted?</h3><ul>{QUEHACER[i.t].map(t => <li key={t}>{t}</li>)}</ul>
    <p className="fn-emerg"><b>Emergencias: línea 123.</b> Defina con su familia un punto de encuentro y lleve a los niños, adultos mayores y personas con discapacidad primero.</p>
    <p className="pub-muted">Datos sintéticos de demostración. Este documento no contiene nombres, documentos ni teléfonos.</p>
  </div></div>
}

type Ctx = { d: Datos; f: Filtros; setF: (f: Filtros) => void; lista: Inmueble[]; sel: string | null; setSel: (id: string | null) => void; ficha: (id: string) => void }

function VistaMapa({ d, f, setF, lista, sel, setSel, ficha }: Ctx) {
  const C = d.porNivel.critico, S = d.simulacion
  const personas = useMemo(() => lista.reduce((a, i) => a + i.per, 0), [lista])
  return <>
    <div className="fn-kpis">
      <Kpi v={fmt(C.inmuebles)} l="inmuebles en riesgo crítico" c="c" /><Kpi v={fmt(C.personas)} l="personas en riesgo crítico" c="c" />
      <Kpi v={C.menores_5} l="menores de 5 años en crítico" /><Kpi v={C.adultos_mayores} l="adultos mayores en crítico" /><Kpi v={C.discapacidad} l="personas con discapacidad en crítico" />
      <Kpi v={`${S.criticos_que_bajan} de ${S.criticos_antes}`} l="críticos que bajan de nivel con el plan" c="g" />
    </div>
    <FiltrosUI d={d} f={f} setF={setF} />
    <div className="pub-grid">
      <div><MapaInmuebles zonas={d.zonasGeo} puntos={lista} zona={f.zona} seleccionado={sel} onPunto={setSel} onZona={z => setF({ ...f, zona: z })} />
        <p className="pub-muted fn-cnt" aria-live="polite">{fmt(lista.length)} inmuebles · {fmt(personas)} personas con los filtros actuales. En pantallas táctiles use dos dedos para mover el mapa.</p></div>
      <div className="pub-side"><Detalle d={d} i={d.inmuebles.find(i => i.id === sel)} onFicha={ficha} /></div>
    </div>
  </>
}

function VistaLista({ d, f, setF, lista, setSel, ficha }: Ctx) {
  const [n, setN] = useState(60)
  const filas = useMemo(() => [...lista].sort((a, b) => a.pos - b.pos), [lista])
  const abrir = (id: string) => { setSel(id); irA('#mapa-detalle') }
  return <>
    <FiltrosUI d={d} f={f} setF={x => { setN(60); setF(x) }} />
    <div className="pub-card"><p className="pub-muted">{fmt(filas.length)} inmuebles priorizados por puntaje (desempate: más personas). Mostrando {Math.min(n, filas.length)}.</p>
      <div className="pub-table-wrap fn-lista"><table><thead><tr><th className="num">#</th><th>Inmueble</th><th>Barrio · Zona</th><th>Amenaza</th><th className="num">Puntaje</th><th>Nivel</th><th>Medida de la zona</th><th className="num">Pers.</th><th className="num">Vuln.</th><th>Principal causa</th><th /></tr></thead><tbody>
        {filas.slice(0, n).map(i => <tr key={i.id} className="click" tabIndex={0} onClick={() => abrir(i.id)} onKeyDown={e => { if (e.key === 'Enter') abrir(i.id) }}>
          <td className="num">{i.pos}</td><td><b>{i.id}</b></td><td>{i.b} · {i.z}</td><td>{TIPO[i.t]}</td><td className="num"><b>{Math.round(i.p)}</b></td><td><Badge n={i.n} /></td><td>{i.m ? MED[i.m][0] : '—'}</td><td className="num">{i.per}</td><td className="num">{i.men + i.may + i.dis}</td><td>{causa(i.x)}</td>
          <td><button type="button" className="fn-btn sec fn-mini" onClick={e => { e.stopPropagation(); ficha(i.id) }}>Ficha</button></td></tr>)}
        {!filas.length && <tr><td colSpan={11} className="pub-muted">Ningún inmueble coincide con los filtros.</td></tr>}
      </tbody></table></div>
      <p>{filas.length > n && <button type="button" className="fn-btn sec" onClick={() => setN(n + 100)}>Mostrar más</button>} <a className="fn-btn sec" href="/api/resultados.csv">Descargar resultados (CSV)</a></p></div>
  </>
}

function Niveles({ d, campo, titulo }: { d: Datos; campo: keyof GrupoNivel; titulo: string }) {
  const mx = Math.max(1, ...NIVS.map(n => d.porNivel[n][campo]))
  return <><h3>{titulo}</h3>{NIVS.map(n => <div className="fn-row fn-row-n" key={n}><span><Badge n={n} /></span><Barra pct={d.porNivel[n][campo] / mx * 100} color={NIV[n][1]} /><span className="v">{fmt(d.porNivel[n][campo])}</span></div>)}</>
}

function VistaIndicadores({ d }: { d: Datos }) {
  const C = d.porNivel.critico, S = d.simulacion
  const medidas = (Object.keys(MED) as Medida[]).filter(m => S.por_medida[m])
  return <>
    <div className="fn-kpis">
      <Kpi v={`${S.criticos_que_bajan} / ${S.criticos_antes}`} l="inmuebles críticos que bajan de nivel con el plan" c="g" />
      <Kpi v={`${fmt(S.personas_antes)} → ${fmt(S.personas_despues)}`} l="personas en riesgo crítico, antes y después del plan" c="g" />
      <Kpi v={medidas.map(m => `${S.por_medida[m]} ${MED[m][0].toLowerCase()}`).join(' · ')} l="zonas por medida" />
    </div>
    <div className="pub-two fn-two">
      <div className="pub-card"><h2>Hoy</h2><Niveles d={d} campo="inmuebles" titulo="Inmuebles por nivel" /><Niveles d={d} campo="personas" titulo="Personas por nivel" /></div>
      <div className="pub-card"><h2>Población vulnerable en riesgo crítico</h2><div className="pub-table-wrap"><table><thead><tr><th>Grupo</th><th className="num">En crítico hoy</th></tr></thead><tbody>
        <tr><td>Menores de 5 años</td><td className="num">{C.menores_5}</td></tr>
        <tr><td>Adultos mayores</td><td className="num">{C.adultos_mayores}</td></tr>
        <tr><td>Personas con discapacidad</td><td className="num">{C.discapacidad}</td></tr></tbody></table></div>
        <p className="pub-muted">La simulación cambia los datos que la medida mejoraría y recalcula con el mismo modelo. Vigilar y comunicar no cambian el puntaje.</p></div>
    </div>
    <div className="pub-card"><h2>Metas por zona, en el orden del plan</h2><div className="pub-table-wrap"><table><thead><tr><th>#</th><th>Zona</th><th>Medida</th><th className="num">Críticos antes → después</th><th className="num">Personas en crítico antes → después</th></tr></thead><tbody>
      {d.plan.map(z => <tr key={z.id_zona}><td>{z.orden}</td><td><b>{z.id_zona}</b> {z.nombre_zona}</td><td>{MED[z.medida][0]}</td><td className="num">{z.criticos_antes} → {z.criticos_despues}</td><td className="num">{fmt(z.personas_antes)} → {fmt(z.personas_despues)}</td></tr>)}</tbody></table></div></div>
  </>
}

function VistaAlertas() {
  return <div className="pub-card"><h2>Alertas de lluvia</h2>
    <p className="pub-muted">El servidor todavía no tiene datos de estaciones ni de lluvia, y el sistema no inventa datos. Esta pestaña se activará cuando exista esa fuente.</p></div>
}

const TIPOS_ALERTA: Record<string, string> = {
  dato_faltante: 'Dato faltante (material, estado o SISBÉN): requiere visita',
  construccion_sin_visita: 'Construcción reciente sin visita técnica',
  hogar_solo_menores: 'Hogar con solo menores de edad',
  evento_antes_construccion: 'Evento registrado antes de la construcción',
  visita_antes_construccion: 'Visita registrada antes de la construcción',
}

function VistaModelo({ d }: { d: Datos }) {
  const total = Object.values(d.alertasPorTipo).reduce((a, b) => a + b, 0)
  const incompletos = d.inmuebles.filter(i => i.est).length
  return <div className="pub-two fn-two2">
    <div className="pub-card"><h2>Calidad de datos: qué se detectó</h2><div className="pub-table-wrap"><table><tbody>
      {Object.entries(d.alertasPorTipo).sort((a, b) => b[1] - a[1]).map(([k, v]) => <tr key={k}><td>{TIPOS_ALERTA[k] ?? k}</td><td className="num">{v}</td></tr>)}
      <tr><td><b>Total de alertas</b></td><td className="num"><b>{total}</b></td></tr>
      <tr><td>Inmuebles con puntaje incompleto</td><td className="num">{incompletos}</td></tr>
    </tbody></table></div>
      <p className="pub-muted">Las inconsistencias se marcan, no se borran. Un dato que falta nunca cuenta como cero: su peso se reparte entre los datos que sí existen.</p></div>
    <div className="pub-card"><h2>Modelo de riesgo (explicable)</h2>
      <p><b>Riesgo = (Amenaza ÷ 100) × (0,5·Vulnerabilidad física + 0,5·Vulnerabilidad social) × Exposición</b>, de 0 a 100.</p>
      <p><b>Niveles:</b> crítico ≥ 40 · alto ≥ 25 · medio ≥ 15 · bajo &lt; 15</p>
      <h3>Amenaza</h3><div>Tipo y nivel del lugar, distancia al cauce o a la vegetación, y pendiente. El muro de contención multiplica la amenaza de deslizamiento por 0,7.</div>
      <h3>Vulnerabilidad física</h3><div>Estado 35 % · material 30 % · eventos previos 20 % · alcantarillado 10 % · ocupación 5 %</div>
      <h3>Vulnerabilidad social (hogar más frágil)</h3><div>Personas que necesitan ayuda 50 % · SISBÉN 30 % · tenencia 20 %</div>
      <h3>Exposición</h3><div>Residencial y mixto: 0,5 + 0,5 × (personas − 1) ÷ 9, máximo 1. Comercial: 0,4.</div></div>
  </div>
}

const PUBLICAS = ['barrios', 'que-hacer']

export default function FuncionarioPanel({ tab }: { tab: string }) {
  const { datos: d, error } = useDatos()
  const [f, setF] = useState<Filtros>(LIMPIO)
  const [sel, setSel] = useState<string | null>(null)
  const [fichaId, setFichaId] = useState<string | null>(null)
  const lista = useMemo(() => (d?.inmuebles ?? []).filter(i => f.niv.includes(i.n) && (!f.loc || i.loc === f.loc) && (!f.barrio || i.b === f.barrio) && (!f.zona || i.z === f.zona) && (!f.tipo || i.t === f.tipo) && (!f.medida || i.m === f.medida)), [d, f])
  useEffect(() => { window.scrollTo(0, 0) }, [tab])
  if (PUBLICAS.includes(tab)) return <PublicoPanel tab={tab} />
  if (error) return <div className="pub-panel fn-panel"><div className="pub-card" role="alert"><p>{error}</p></div></div>
  if (!d) return <div className="pub-panel fn-panel"><p role="status">Cargando datos del servidor…</p></div>
  const ctx: Ctx = { d, f, setF, lista, sel, setSel, ficha: setFichaId }
  const ficha = fichaId ? d.inmuebles.find(i => i.id === fichaId) : undefined
  return <div className="pub-panel fn-panel">
    {tab === 'lista-priorizada' ? <VistaLista {...ctx} /> : tab === 'indicadores-metas' ? <VistaIndicadores d={d} />
      : tab === 'alertas-envio' ? <VistaAlertas /> : tab === 'modelo-calidad' ? <VistaModelo d={d} /> : <VistaMapa {...ctx} />}
    {ficha && <Ficha d={d} i={ficha} onCerrar={() => setFichaId(null)} />}
  </div>
}
