import { useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import MapaInmuebles from './MapaInmuebles'
import PublicoPanel from '../publico/PublicoPanel'
import { NIV, NIVS } from '../publico/niveles'
import type { Nivel } from '../publico/niveles'
import { DATA, INMUEBLES, MED, QUEHACER, TIPO, ZONA_PLAN, cop, fmt } from './datos'
import type { Inmueble, Medida } from './datos'
import './funcionario.css'

type Filtros = { loc: string; barrio: string; zona: string; tipo: string; medida: string; niv: Nivel[] }
const LIMPIO: Filtros = { loc: '', barrio: '', zona: '', tipo: '', medida: '', niv: [...NIVS] }
const uniq = (k: 'loc' | 'b') => [...new Set(INMUEBLES.map(i => i[k]))].sort((a, b) => a.localeCompare(b, 'es'))
const LOCALIDADES = uniq('loc'), BARRIOS = uniq('b')
const irA = (hash: string) => { window.location.hash = hash }

const Badge = ({ n }: { n: Nivel }) => <span className={`pub-badge n-${n}`}>{NIV[n][0]}</span>
const Kpi = ({ v, l, c = '' }: { v: ReactNode; l: string; c?: string }) => <div className={`fn-kpi ${c}`}><b>{v}</b><span>{l}</span></div>
const Barra = ({ pct, color = 'var(--blue)' }: { pct: number; color?: string }) => <div className="fn-bar"><i style={{ width: `${Math.max(0, Math.min(100, pct))}%`, background: color }} /></div>

function FiltrosUI({ f, setF }: { f: Filtros; setF: (f: Filtros) => void }) {
  const sel = (k: keyof Omit<Filtros, 'niv'>, label: string, opts: [string, string][]) => <label className="pub-field">{label}
    <select value={f[k]} onChange={e => setF({ ...f, [k]: e.target.value })}><option value="">Todos</option>{opts.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select></label>
  const alternar = (n: Nivel) => { const s = f.niv.includes(n) ? f.niv.filter(x => x !== n) : [...f.niv, n]; setF({ ...f, niv: s.length ? s : [n] }) }
  return <div className="pub-card fn-filtros">
    <div className="pub-filters">
      {sel('loc', 'Localidad', LOCALIDADES.map(x => [x, x]))}
      {sel('barrio', 'Barrio', BARRIOS.map(x => [x, x]))}
      {sel('zona', 'Zona', DATA.plan.map(z => z.id_zona).sort().map(z => [z, `${z} · ${ZONA_PLAN[z].nombre_zona}`]))}
      {sel('tipo', 'Amenaza', Object.entries(TIPO))}
      {sel('medida', 'Medida', (Object.keys(MED) as Medida[]).map(m => [m, MED[m][0]]))}
    </div>
    <div className="fn-chips">{NIVS.map(n => <button type="button" key={n} className={`fn-chip n-${n} ${f.niv.includes(n) ? 'on' : ''}`} aria-pressed={f.niv.includes(n)} onClick={() => alternar(n)}>{NIV[n][0]}</button>)}
      <button type="button" className="fn-chip" onClick={() => setF({ ...LIMPIO, niv: [...NIVS] })}>Limpiar filtros</button></div>
  </div>
}

function Factores({ i }: { i: Inmueble }) {
  const fila = (l: string, v: number, c: string) => <div className="fn-row" key={l}><span>{l}</span><Barra pct={v * 100} color={c} /><span className="v">{v.toFixed(2)}</span></div>
  return <>{fila('Amenaza', i.A, '#2a7fc1')}{fila('Vulnerabilidad física', i.VF, '#8a5cc7')}{fila('Vulnerabilidad social', i.VS, '#c75c9b')}{fila('Exposición', i.E, '#d9680b')}</>
}

function Detalle({ i, onFicha }: { i: Inmueble | undefined; onFicha: (id: string) => void }) {
  if (!i) return <div className="pub-card"><h2>Detalle del inmueble</h2><p className="pub-muted">Haga clic en un punto del mapa o en una fila de la lista para ver por qué tiene ese puntaje y qué medida se recomienda.</p></div>
  const max = Math.max(1, ...i.x.map(d => d.puntos))
  const efecto = i.m === 'reubicar' ? 'Exposición → 0' : i.m === 'mitigar' ? `${DATA.modelo.EFECTO[i.t].obra}${i.mej ? ' + mejoramiento estructural' : ''}` : 'Sin reducción modelada'
  return <div className="pub-card">
    <div className="fn-head"><div className="fn-big" style={{ color: NIV[i.n][1] }}>{Math.round(i.p)}</div>
      <div><div><Badge n={i.n} /> <span className="pub-muted">posición #{i.pos} de {INMUEBLES.length}</span></div><b>{i.id}</b> · {i.dir}<div className="pub-muted">{i.b} · {i.loc} · {i.z} {ZONA_PLAN[i.z]?.nombre_zona}</div></div></div>
    <h3>Por qué subió su puntaje</h3>
    {i.x.length ? i.x.map(d => <div className="fn-row fn-row-x" key={d.variable}><span>{d.etiqueta} <span className="pub-muted">· {d.detalle}</span></span><Barra pct={d.puntos / max * 100} color="var(--crit)" /><span className="v">+{d.puntos}</span></div>) : <p className="pub-muted">Ninguna variable aporta de forma destacada.</p>}
    <p className="pub-muted">Puntos que bajaría el puntaje si esa variable tuviera el valor típico de su tipo de amenaza.</p>
    <h3>Factores del modelo (0–1)</h3><Factores i={i} />
    <p className="pub-muted">Riesgo = Amenaza × ({DATA.modelo.W_V.vf}·VF + {DATA.modelo.W_V.vs}·VS) × Exposición</p>
    <h3>Medida recomendada</h3><p><span className="fn-pill">{MED[i.m][0]}</span> {MED[i.m][1]}</p>
    <p>Efecto: {efecto}<br />Puntaje <b>{Math.round(i.p)}</b> → <b>{Math.round(i.pp)}</b> <Badge n={i.n} /> → <Badge n={i.np} />{i.c ? <> · costo est. <b>{cop(i.c)}</b></> : null}</p>
    <p>{i.per} persona(s) en {i.hog} hogar(es): {i.men} menor(es) de 5 · {i.may} mayor(es) · {i.dis} con discapacidad</p>
    {i.nuevo && <span className="fn-pill w">Construcción 2026 sin visita técnica</span>} {i.est && <span className="fn-pill w">Dato estructural estimado</span>}
    <p style={{ marginTop: 10 }}><button type="button" className="fn-btn" onClick={() => onFicha(i.id)}>Ficha para la familia (imprimible)</button></p>
  </div>
}

function Ficha({ i, onCerrar }: { i: Inmueble; onCerrar: () => void }) {
  const z = ZONA_PLAN[i.z]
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
    <h3>¿Por qué?</h3><ul>{i.x.slice(0, 4).map(d => <li key={d.variable}>{d.etiqueta}: {d.detalle}</li>)}</ul>
    <h3>¿Qué haremos?</h3><p>{msg[i.m]}</p>
    <h3>¿Qué puede hacer usted?</h3><ul>{QUEHACER[i.t].map(t => <li key={t}>{t}</li>)}</ul>
    <p className="fn-emerg"><b>Emergencias: línea 123.</b> Defina con su familia un punto de encuentro y lleve a los niños, adultos mayores y personas con discapacidad primero.</p>
    <p className="pub-muted">Datos sintéticos de demostración. Este documento no contiene nombres, documentos ni teléfonos.</p>
  </div></div>
}

type Ctx = { f: Filtros; setF: (f: Filtros) => void; lista: Inmueble[]; sel: string | null; setSel: (id: string | null) => void; ficha: (id: string) => void }

function VistaMapa({ f, setF, lista, sel, setSel, ficha }: Ctx) {
  const K = DATA.kpi
  const personas = useMemo(() => lista.reduce((a, i) => a + i.per, 0), [lista])
  return <>
    <div className="fn-kpis">
      <Kpi v={fmt(K.por_nivel_inmuebles.critico)} l="inmuebles en riesgo crítico" c="c" /><Kpi v={fmt(K.criticos_personas)} l="personas en riesgo crítico" c="c" />
      <Kpi v={K.criticos_menores5} l="menores de 5 años en crítico" /><Kpi v={K.criticos_mayores} l="adultos mayores en crítico" /><Kpi v={K.criticos_discapacidad} l="personas con discapacidad en crítico" />
      <Kpi v={`${K.criticos_bajan} de ${K.por_nivel_inmuebles.critico}`} l="críticos que bajan de nivel con el plan" c="g" />
    </div>
    <FiltrosUI f={f} setF={setF} />
    <div className="pub-grid">
      <div><MapaInmuebles puntos={lista} zona={f.zona} seleccionado={sel} onPunto={setSel} onZona={z => setF({ ...f, zona: z })} />
        <p className="pub-muted fn-cnt" aria-live="polite">{fmt(lista.length)} inmuebles · {fmt(personas)} personas con los filtros actuales. En pantallas táctiles use dos dedos para mover el mapa.</p></div>
      <div className="pub-side"><Detalle i={INMUEBLES.find(i => i.id === sel)} onFicha={ficha} /></div>
    </div>
  </>
}

function PlanFila({ z, abierta, alternar, verMapa }: { z: typeof DATA.plan[number]; abierta: boolean; alternar: () => void; verMapa: (z: string) => void }) {
  return <>
    <tr className={`click ${abierta ? 'on' : ''}`} tabIndex={0} aria-expanded={abierta} onClick={alternar} onKeyDown={e => { if (e.key === 'Enter') alternar() }}>
      <td><b>{z.orden_intervencion}</b></td><td><b>{z.id_zona}</b> {z.nombre_zona}<div className="pub-muted">{TIPO[z.tipo_amenaza]} · {z.localidad}</div></td><td>{z.fase.split(' (')[0]}</td>
      <td><span className="fn-pill">{z.medida_principal}</span><div className="pub-muted">{z.desglose_medidas}</div></td>
      <td className="num">{z.inmuebles}</td><td className="num">{fmt(z.personas)}</td><td className="num">{z.criticos}</td><td className="num">{z.altos}</td><td className="num">{z.vulnerables_crit_alto}</td><td className="num">{z.criticos_bajan}/{z.criticos}</td><td className="num">{cop(z.costo_plan_cop)}</td></tr>
    {abierta && <tr><td /><td colSpan={10}><b>Regla que justifica la decisión:</b> {z.regla_justificacion}<br /><span className="pub-muted">Mitigar vs. reubicar todo lo crítico/alto → costo {cop(z.costo_todo_mitigar_cop)} vs {cop(z.costo_todo_reubicar_cop)}.</span>{' '}
      <a href="#mapa-detalle" onClick={e => { e.preventDefault(); verMapa(z.id_zona) }}>Ver en el mapa →</a></td></tr>}
  </>
}

function VistaPlan({ verMapa }: { verMapa: (z: string) => void }) {
  const [abierta, setAbierta] = useState<string | null>(null)
  const K = DATA.kpi
  return <>
    <div className="pub-card"><h2>Respuesta rápida: ¿qué zonas atiendo primero, con qué medida y por qué?</h2>
      <p>Las zonas se ordenan por un <b>índice de prioridad</b> (0–100) = 40 % personas vulnerables en riesgo crítico/alto + 25 % personas en riesgo crítico + 20 % proporción de inmuebles críticos/altos + 15 % personas afectadas históricamente. Se agrupan en 3 fases.</p>
      <div className="fn-kpis">{K.por_fase.map(x => <Kpi key={x.fase} v={`${x.criticos_bajan_acum} críticos`} l={`${x.fase}: acumulado ${fmt(x.personas_bajan_acum)} personas · ${cop(x.costo_acum_cop)}`} c="g" />)}</div></div>
    <div className="pub-card"><div className="pub-table-wrap"><table><thead><tr><th>#</th><th>Zona</th><th>Fase</th><th>Medida principal</th><th className="num">Inmuebles</th><th className="num">Personas</th><th className="num">Crít.</th><th className="num">Altos</th><th className="num">Vulnerables crít/alto</th><th className="num">Crít. que bajan</th><th className="num">Costo</th></tr></thead><tbody>
      {DATA.plan.map(z => <PlanFila key={z.id_zona} z={z} abierta={abierta === z.id_zona} alternar={() => setAbierta(abierta === z.id_zona ? null : z.id_zona)} verMapa={verMapa} />)}
    </tbody></table></div><p className="pub-muted">Haga clic en una zona para ver la regla que justifica la decisión.</p></div>
  </>
}

function VistaLista({ f, setF, lista, setSel, ficha }: Ctx) {
  const [n, setN] = useState(60)
  const filas = useMemo(() => [...lista].sort((a, b) => a.pos - b.pos), [lista])
  const csv = () => {
    const rows = [['id_inmueble', 'puntaje', 'nivel', 'posicion', 'zona', 'barrio', 'medida'], ...filas.map(i => [i.id, i.p, i.n, i.pos, i.z, `"${i.b}"`, i.m])]
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([rows.map(r => r.join(',')).join('\n')], { type: 'text/csv' })); a.download = 'lista_priorizada.csv'; a.click(); URL.revokeObjectURL(a.href)
  }
  const abrir = (id: string) => { setSel(id); irA('#mapa-detalle') }
  return <>
    <FiltrosUI f={f} setF={x => { setN(60); setF(x) }} />
    <div className="pub-card"><p className="pub-muted">{fmt(filas.length)} inmuebles priorizados por puntaje (desempate: población vulnerable). Mostrando {Math.min(n, filas.length)}.</p>
      <div className="pub-table-wrap fn-lista"><table><thead><tr><th className="num">#</th><th>Inmueble</th><th>Barrio · Zona</th><th>Amenaza</th><th className="num">Puntaje</th><th>Nivel</th><th>Medida</th><th className="num">Pers.</th><th className="num">Vuln.</th><th>Principal causa</th><th /></tr></thead><tbody>
        {filas.slice(0, n).map(i => <tr key={i.id} className="click" tabIndex={0} onClick={() => abrir(i.id)} onKeyDown={e => { if (e.key === 'Enter') abrir(i.id) }}>
          <td className="num">{i.pos}</td><td><b>{i.id}</b></td><td>{i.b} · {i.z}</td><td>{TIPO[i.t]}</td><td className="num"><b>{Math.round(i.p)}</b></td><td><Badge n={i.n} /></td><td>{MED[i.m][0]}</td><td className="num">{i.per}</td><td className="num">{i.men + i.may + i.dis}</td><td>{i.x[0]?.etiqueta ?? '—'}</td>
          <td><button type="button" className="fn-btn sec fn-mini" onClick={e => { e.stopPropagation(); ficha(i.id) }}>Ficha</button></td></tr>)}
        {!filas.length && <tr><td colSpan={11} className="pub-muted">Ningún inmueble coincide con los filtros.</td></tr>}
      </tbody></table></div>
      <p>{filas.length > n && <button type="button" className="fn-btn sec" onClick={() => setN(n + 100)}>Mostrar más</button>} <button type="button" className="fn-btn sec" onClick={csv}>Descargar lista (CSV)</button></p></div>
  </>
}

function Niveles({ obj, titulo }: { obj: Record<Nivel, number>; titulo: string }) {
  const mx = Math.max(...NIVS.map(n => obj[n]))
  return <><h3>{titulo}</h3>{NIVS.map(n => <div className="fn-row fn-row-n" key={n}><span><Badge n={n} /></span><Barra pct={obj[n] / mx * 100} color={NIV[n][1]} /><span className="v">{fmt(obj[n])}</span></div>)}</>
}

function VistaIndicadores() {
  const K = DATA.kpi
  const comp: [string, number, number][] = [['Plan recomendado (mixto)', K.costo_plan_cop, K.criticos_bajan], ['Mitigar todo lo crítico/alto', K.costo_todo_mitigar_cop, K.criticos_bajan_todo_mitigar], ['Reubicar todo lo crítico/alto', K.costo_todo_reubicar_cop, K.criticos_bajan_todo_reubicar]]
  return <>
    <div className="fn-kpis">
      <Kpi v={`${K.criticos_bajan} / ${K.por_nivel_inmuebles.critico}`} l="inmuebles críticos que bajan de nivel (meta)" c="g" />
      <Kpi v={`${fmt(K.personas_bajan)} / ${fmt(K.criticos_personas)}`} l="personas en crítico que salen de ese nivel" c="g" />
      <Kpi v={`${K.menores5_bajan} / ${K.discap_bajan} / ${K.mayores_bajan}`} l="menores 5 / discapacidad / mayores beneficiados" c="g" />
      <Kpi v={`${K.criticos_bajan_conservador} de ${K.por_nivel_inmuebles.critico}`} l="meta en escenario conservador (medidas rinden 30 % menos)" />
      <Kpi v={cop(K.costo_plan_cop)} l="costo estimado del plan" />
    </div>
    <div className="pub-two fn-two">
      <div className="pub-card"><h2>Hoy</h2><Niveles obj={K.por_nivel_inmuebles} titulo="Inmuebles por nivel" /><Niveles obj={K.por_nivel_personas} titulo="Personas por nivel" /></div>
      <div className="pub-card"><h2>Si se ejecuta el plan</h2><Niveles obj={K.por_nivel_post_inmuebles} titulo="Inmuebles por nivel" /><Niveles obj={K.por_nivel_post_personas} titulo="Personas por nivel" />
        <p className="pub-muted">Los inmuebles "reubicados" figuran con exposición cero. Las medidas "vigilar" y "comunicar" no modelan reducción de riesgo (conservador).</p></div>
    </div>
    <div className="pub-card"><h2>Población vulnerable en riesgo crítico</h2><div className="pub-table-wrap"><table><thead><tr><th>Grupo</th><th className="num">En crítico hoy</th><th className="num">Salen de crítico con el plan</th></tr></thead><tbody>
      <tr><td>Menores de 5 años</td><td className="num">{K.criticos_menores5}</td><td className="num">{K.menores5_bajan}</td></tr>
      <tr><td>Adultos mayores</td><td className="num">{K.criticos_mayores}</td><td className="num">{K.mayores_bajan}</td></tr>
      <tr><td>Personas con discapacidad</td><td className="num">{K.criticos_discapacidad}</td><td className="num">{K.discap_bajan}</td></tr></tbody></table></div></div>
    <div className="pub-card"><h2>Mitigar vs. reubicar: costo y efecto</h2>
      {comp.map(([l, c, b]) => <div className="fn-row fn-row-cmp" key={l}><span>{l}</span><Barra pct={c / K.costo_todo_reubicar_cop * 100} /><span className="v"><b>{cop(c)}</b> · {b} crít.</span></div>)}
      <p className="pub-muted">Costos de referencia ficticios con supuestos de metros de obra por vivienda: son una guía de priorización, no un presupuesto. Mitigar es más barato pero deja a las familias en el sitio de amenaza; el plan mixto reubica solo donde la obra no basta.</p></div>
    <div className="pub-card"><h2>Metas por fase</h2><div className="pub-table-wrap"><table><thead><tr><th>Fase</th><th>Zonas</th><th className="num">Críticos que bajan (acum.)</th><th className="num">Personas (acum.)</th><th className="num">Costo acum.</th></tr></thead><tbody>
      {K.por_fase.map(x => <tr key={x.fase}><td>{x.fase}</td><td>{x.zonas.join(', ')}</td><td className="num">{x.criticos_bajan_acum}</td><td className="num">{fmt(x.personas_bajan_acum)}</td><td className="num">{cop(x.costo_acum_cop)}</td></tr>)}</tbody></table></div></div>
  </>
}

function VistaAlertas() {
  const R = DATA.alertas.resumen
  const [id, setId] = useState(R[0].id_zona)
  const [mm, setMm] = useState(22)
  const [log, setLog] = useState('Sin envíos todavía.')
  const r = R.find(x => x.id_zona === id) ?? R[0]
  const over = mm >= r.umbral_mm_h
  const nombre = (z: string) => ZONA_PLAN[z]?.nombre_zona ?? ''
  const enviar = () => {
    const n = DATA.notif[id] ?? { enviables: 0, excluidos: 0, canales: {} }, ts = new Date().toLocaleTimeString('es-CO')
    const msg = `Alcaldía de Barranquilla: lluvia de ${mm} mm/h supera el umbral (${r.umbral_mm_h}) en ${nombre(id)}. Aléjese del cauce/ladera y siga las rutas de evacuación. Emergencias: 123.`
    setLog(`[${ts}] ${over ? `ALERTA GENERAL por zona (sin restricción de habeas data): ${id} → altavoces, redes y app` : 'Lluvia bajo el umbral: no se envía nada.'}\n` + (over
      ? `[${ts}] Mensaje: "${msg}"\n[${ts}] Mensajes DIRIGIDOS a hogares en riesgo crítico/alto (solo acepta_notificaciones = True): ${n.enviables} → ${Object.entries(n.canales).map(([k, c]) => `${k}: ${c}`).join(', ') || '—'}\n[${ts}] Excluidos por no autorizar notificaciones (Ley 1581): ${n.excluidos}\n[SIMULACIÓN: no se envió ningún mensaje real]` : ''))
  }
  return <>
    <div className="pub-card"><h2>Alerta temprana por lluvia · septiembre 2026</h2>
      <p>Cuando la lluvia en una hora (mm/h) supera el <b>umbral de la zona</b>, se dispara una alerta general. Estaciones pluviométricas → zonas que cubren.</p>
      <div className="pub-table-wrap"><table><thead><tr><th>Zona</th><th>Estación</th><th className="num">Umbral mm/h</th><th className="num">Máx. observada</th><th className="num">Horas sobre umbral</th><th>Primera alerta</th></tr></thead><tbody>
        {R.map(x => <tr key={x.id_zona}><td><b>{x.id_zona}</b> {nombre(x.id_zona)}</td><td>{x.estacion}</td><td className="num">{x.umbral_mm_h}</td><td className="num">{x.max_mm_h}</td><td className="num">{x.horas_sobre_umbral ? <b className="pub-crit">{x.horas_sobre_umbral}</b> : 0}</td><td>{x.primera_alerta ?? '—'}</td></tr>)}</tbody></table></div></div>
    <div className="pub-card"><h2>Probar y simular el envío de una alerta</h2>
      <div className="pub-filters"><label className="pub-field">Zona<select value={id} onChange={e => setId(e.target.value)}>{R.map(x => <option key={x.id_zona} value={x.id_zona}>{x.id_zona} · {nombre(x.id_zona)}</option>)}</select></label>
        <label className="pub-field">Lluvia observada (mm/h)<input type="range" min={0} max={60} value={mm} onChange={e => setMm(+e.target.value)} /></label><b>{mm} mm/h (umbral {r.umbral_mm_h})</b></div>
      {over ? <div className="pub-note pub-note-crit"><b>ALERTA en {id}:</b> la lluvia supera el umbral. Se recomienda alejarse del cauce/ladera y activar el plan de contingencia.</div>
        : <div className="pub-note pub-note-ok">Sin alerta: lluvia por debajo del umbral ({r.umbral_mm_h} mm/h).</div>}
      <p><button type="button" className="fn-btn" onClick={enviar}>Simular envío de alertas</button></p>
      <pre className="fn-log" aria-live="polite">{log}</pre></div>
  </>
}

function VistaModelo() {
  const M = DATA.modelo, L = DATA.calidad
  const pesos = (o: Record<string, number>) => Object.entries(o).map(([k, v]) => `${k}: ${v}`).join(' · ')
  const grupo = (titulo: string, o: Record<string, Record<string, number>>) => <><h3>{titulo}</h3>{Object.entries(o).map(([k, v]) => <div key={k}><b>{TIPO[k as keyof typeof TIPO]}</b>: {pesos(v)}</div>)}</>
  const n = (k: string) => L[k] as number
  return <div className="pub-two fn-two2">
    <div className="pub-card"><h2>Calidad de datos: qué se detectó y cómo se trató</h2><div className="pub-table-wrap"><table><tbody>
      <tr><td>Filas originales / finales</td><td className="num">{n('filas_originales')} → {n('filas_finales')}</td></tr>
      <tr><td>Inmuebles duplicados eliminados</td><td className="num">{n('duplicados_eliminados')}</td></tr>
      <tr><td>Coordenadas invertidas corregidas ({L.ids_coordenadas_invertidas.join(', ')})</td><td className="num">{n('coordenadas_invertidas_corregidas')}</td></tr>
      <tr><td>Barrios en mayúsculas normalizados</td><td className="num">{n('barrios_normalizados')}</td></tr>
      <tr><td>Vacíos en material / estado (imputados con la moda de la zona y marcados como estimados, +0,05 de prudencia)</td><td className="num">{n('vacios_material')} / {n('vacios_estado')}</td></tr>
      <tr><td>Construcciones de 2026 / sin visita técnica (→ vigilar)</td><td className="num">{n('construcciones_2026')} / {n('construcciones_2026_sin_visita')}</td></tr>
      <tr><td>Inmuebles sin personas (lotes)</td><td className="num">{n('inmuebles_sin_personas')}</td></tr>
      <tr><td>Fuera del polígono de su zona: amenaza baja (esperado) / alta-media (a revisar)</td><td className="num">{n('fuera_de_poligono_amenaza_baja_esperado')} / {n('fuera_de_poligono_amenaza_alta_media_revisar')}</td></tr>
    </tbody></table></div></div>
    <div className="pub-card"><h2>Modelo de riesgo (explicable)</h2>
      <p><b>Riesgo = Amenaza × ({M.W_V.vf}·VF + {M.W_V.vs}·VS) × Exposición</b>, reescalado a 0–100 (100 puntos = riesgo bruto de {M.REF_RAW}).</p>
      <p><b>Niveles:</b> crítico ≥ {M.CORTES.critico} · alto ≥ {M.CORTES.alto} · medio ≥ {M.CORTES.medio} · bajo &lt; {M.CORTES.medio}</p>
      {grupo('Amenaza (pesos por tipo)', M.W_AMENAZA)}{grupo('Vulnerabilidad física', M.W_VF)}
      <h3>Vulnerabilidad social</h3><div>{pesos(M.W_VS)}</div>
      <h3>Efecto de las medidas (supuestos editables)</h3>{Object.entries(M.EFECTO).map(([k, v]) => <div key={k}><b>{TIPO[k as keyof typeof TIPO]}</b>: {v.obra} → amenaza ×{v.a_mult}</div>)}
      <p className="pub-muted">Mejoramiento estructural → vulnerabilidad física ×{M.VF_MULT} · Reubicación → exposición = 0 · Reubicación {cop(M.COSTO_REUBICACION)}/vivienda · Mejoramiento {cop(M.COSTO_MEJORAMIENTO)}/vivienda</p></div>
  </div>
}

const PUBLICAS = ['barrios', 'que-hacer']

export default function FuncionarioPanel({ tab }: { tab: string }) {
  const [f, setF] = useState<Filtros>(LIMPIO)
  const [sel, setSel] = useState<string | null>(null)
  const [fichaId, setFichaId] = useState<string | null>(null)
  const lista = useMemo(() => INMUEBLES.filter(i => f.niv.includes(i.n) && (!f.loc || i.loc === f.loc) && (!f.barrio || i.b === f.barrio) && (!f.zona || i.z === f.zona) && (!f.tipo || i.t === f.tipo) && (!f.medida || i.m === f.medida)), [f])
  useEffect(() => { window.scrollTo(0, 0) }, [tab])
  if (PUBLICAS.includes(tab)) return <PublicoPanel tab={tab} />
  const ctx: Ctx = { f, setF, lista, sel, setSel, ficha: setFichaId }
  const ficha = fichaId ? INMUEBLES.find(i => i.id === fichaId) : undefined
  return <div className="pub-panel fn-panel">
    {tab === 'plan-zona' ? <VistaPlan verMapa={z => { setF({ ...f, zona: z }); irA('#mapa-detalle') }} /> : tab === 'lista-priorizada' ? <VistaLista {...ctx} /> : tab === 'indicadores-metas' ? <VistaIndicadores />
      : tab === 'alertas-envio' ? <VistaAlertas /> : tab === 'modelo-calidad' ? <VistaModelo /> : <VistaMapa {...ctx} />}
    {ficha && <Ficha i={ficha} onCerrar={() => setFichaId(null)} />}
  </div>
}
