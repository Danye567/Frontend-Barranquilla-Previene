import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { PointerEvent as ReactPointerEvent } from 'react'
import datos from './data/publico.json'
import './publico.css'

type Nivel = 'critico' | 'alto' | 'medio' | 'bajo'
type Amenaza = 'inundacion' | 'deslizamiento' | 'incendio_forestal'
type Zona = { id_zona: string; nombre_zona: string; tipo_amenaza: Amenaza; localidad: string; barrios: string; inmuebles_en_zona: number; riesgo_alto_o_critico: number | string; pct_alto_o_critico: number; nivel_zona: Nivel }
type Barrio = { barrio: string; localidad: string; inmuebles: number; riesgo_alto_o_critico: number | string; pct_alto_o_critico: number; zonas: string[] }
type Resumen = { id_zona: string; estacion: string; umbral_mm_h: number; horas_sobre_umbral: number; max_mm_h: number; primera_alerta: string | null }
type Coord = number[]
type Feature = { properties: { id_zona: string; nombre_zona: string; nivel_amenaza: 'alta' | 'media' | null; elemento: 'zona' | 'cauce' }; geometry: { type: string; coordinates: Coord[][] | Coord[] } }

const GEO = (datos.zonas_geo as unknown as { features: Feature[] }).features
const ZONAS = datos.zonas as unknown as Zona[]
const BARRIOS = datos.barrios as unknown as Barrio[]
const RESUMEN = datos.alertas.resumen as unknown as Resumen[]

const NIV: Record<Nivel, [string, string, string]> = { critico: ['Crítico', '#b3261e', '179,38,30'], alto: ['Alto', '#d9680b', '217,104,11'], medio: ['Medio', '#e0b400', '224,180,0'], bajo: ['Bajo', '#2f855a', '47,133,90'] }
const NIVS: Nivel[] = ['critico', 'alto', 'medio', 'bajo']
const TIPO: Record<Amenaza, string> = { inundacion: 'Inundación', deslizamiento: 'Deslizamiento', incendio_forestal: 'Incendio de cobertura vegetal' }
const QUEHACER: Record<Amenaza, string[]> = {
  inundacion: ['Conozca la ruta de evacuación y el punto de encuentro de su barrio.', 'Mantenga documentos, medicinas y objetos de valor en un lugar alto.', 'Con lluvia fuerte aléjese del cauce y no cruce corrientes de agua.', 'Mantenga limpio el frente de su vivienda: sin basura que tape sumideros o caños.', 'En emergencia llame a la línea 123.'],
  deslizamiento: ['Revise grietas nuevas en pisos, paredes o el terreno y repórtelas.', 'No excave, corte ni sobrecargue la ladera; desvíe las aguas lluvias lejos del talud.', 'Si ve agua turbia, árboles inclinados o escucha ruidos del terreno, evacúe de inmediato.', 'Conozca la ruta de evacuación y el punto de encuentro.', 'En emergencia llame a la línea 123.'],
  incendio_forestal: ['No haga quemas ni arroje colillas o vidrios en lotes con vegetación.', 'Mantenga limpio el lote y el contorno de la vivienda de maleza seca.', 'Conozca la ruta de salida; evite zonas con humo.', 'Reporte focos de fuego de inmediato.', 'En emergencia llame a la línea 123 (Bomberos).'],
}
const zinfo: Record<string, Zona> = Object.fromEntries(ZONAS.map(z => [z.id_zona, z]))

/* ---------- proyección del mapa ---------- */
const walk = (c: unknown, fn: (p: Coord) => void): void => { const a = c as unknown[]; if (typeof a[0] === 'number') fn(a as Coord); else a.forEach(x => walk(x, fn)) }
const B = { lo: 1e9, hi: -1e9, la: 1e9, ha: -1e9 }
GEO.forEach(f => walk(f.geometry.coordinates, ([x, y]) => { B.lo = Math.min(B.lo, x); B.hi = Math.max(B.hi, x); B.la = Math.min(B.la, y); B.ha = Math.max(B.ha, y) }))
const KX = Math.cos(((B.la + B.ha) / 2) * Math.PI / 180)
const PX = (lon: number) => (lon - B.lo) * KX * 1e5
const PY = (lat: number) => (B.ha - lat) * 1e5
type Box = { x: number; y: number; w: number; h: number }
const FULL: Box = { x: -400, y: -400, w: (B.hi - B.lo) * KX * 1e5 + 800, h: (B.ha - B.la) * 1e5 + 800 }
const ring = (r: Coord[]) => 'M' + r.map(([x, y]) => `${PX(x).toFixed(0)} ${PY(y).toFixed(0)}`).join('L') + 'Z'
const line = (r: Coord[]) => 'M' + r.map(([x, y]) => `${PX(x).toFixed(0)} ${PY(y).toFixed(0)}`).join('L')
function zoneBox(id: string): Box {
  const b = { lo: 1e9, hi: -1e9, la: 1e9, ha: -1e9 }
  GEO.filter(f => f.properties.id_zona === id).forEach(f => walk(f.geometry.coordinates, ([x, y]) => { b.lo = Math.min(b.lo, x); b.hi = Math.max(b.hi, x); b.la = Math.min(b.la, y); b.ha = Math.max(b.ha, y) }))
  const x0 = PX(b.lo), x1 = PX(b.hi), y0 = PY(b.ha), y1 = PY(b.la), pad = Math.max(x1 - x0, y1 - y0) * 0.12
  return { x: x0 - pad, y: y0 - pad, w: x1 - x0 + 2 * pad, h: y1 - y0 + 2 * pad }
}
const SHAPES = GEO.map((f, i) => {
  const p = f.properties
  if (p.elemento === 'cauce') return { key: i, kind: 'cauce' as const, d: line(f.geometry.coordinates as Coord[]), p, cx: 0, cy: 0 }
  const r = (f.geometry.coordinates as Coord[][])[0]
  let sx = 0, sy = 0; r.forEach(([x, y]) => { sx += PX(x); sy += PY(y) })
  return { key: i, kind: 'zona' as const, d: ring(r), p, cx: sx / r.length, cy: sy / r.length }
})

function MapaZonas({ selected, onSelect }: { selected: string | null; onSelect: (id: string) => void }) {
  const wrap = useRef<HTMLDivElement>(null)
  const svgRef = useRef<SVGSVGElement>(null)
  const [size, setSize] = useState({ w: 0, h: 0 })
  const [vb, setVb] = useState<Box>(FULL)
  const drag = useRef<{ x: number; y: number; vb: Box; moved: boolean } | null>(null)
  const ready = useRef(false)

  const fitBox = (b: Box, s = size): Box => {
    const r = s.w / (s.h || 1) || 1.3
    let w = b.w, h = b.h
    if (w / h < r) w = h * r; else h = w / r
    return { x: b.x - (w - b.w) / 2, y: b.y - (h - b.h) / 2, w, h }
  }
  useLayoutEffect(() => {
    const el = wrap.current; if (!el) return
    const measure = () => { const s = { w: el.clientWidth, h: el.clientHeight }; setSize(s); if (!ready.current && s.w) { ready.current = true; setVb(fitBox(FULL, s)) } }
    measure()
    const ro = new ResizeObserver(measure); ro.observe(el)
    return () => ro.disconnect()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  useEffect(() => { if (ready.current) setVb(fitBox(selected ? zoneBox(selected) : FULL)) }, [selected]) // eslint-disable-line react-hooks/exhaustive-deps

  const zoom = (f: number, cx = vb.x + vb.w / 2, cy = vb.y + vb.h / 2) => setVb(v => ({ x: cx - (cx - v.x) * f, y: cy - (cy - v.y) * f, w: v.w * f, h: v.h * f }))
  useEffect(() => {
    const svg = svgRef.current; if (!svg) return
    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      const r = svg.getBoundingClientRect()
      setVb(v => { const cx = v.x + (e.clientX - r.left) / r.width * v.w, cy = v.y + (e.clientY - r.top) / r.height * v.h, f = e.deltaY < 0 ? 0.8 : 1.25; return { x: cx - (cx - v.x) * f, y: cy - (cy - v.y) * f, w: v.w * f, h: v.h * f } })
    }
    svg.addEventListener('wheel', onWheel, { passive: false })
    return () => svg.removeEventListener('wheel', onWheel)
  }, [])

  const down = (e: ReactPointerEvent<SVGSVGElement>) => { drag.current = { x: e.clientX, y: e.clientY, vb, moved: false } }
  const move = (e: ReactPointerEvent<SVGSVGElement>) => {
    const d = drag.current; if (!d) return
    const k = d.vb.w / (size.w || 1)
    if (!d.moved && Math.abs(e.clientX - d.x) + Math.abs(e.clientY - d.y) > 4) { d.moved = true; e.currentTarget.setPointerCapture(e.pointerId) }
    if (!d.moved) return
    setVb({ ...d.vb, x: d.vb.x - (e.clientX - d.x) * k, y: d.vb.y - (e.clientY - d.y) * k })
  }
  const px = size.w || 800
  const fs = 12 * vb.w / px

  return <div className="pub-map" ref={wrap}>
    <svg ref={svgRef} viewBox={`${vb.x} ${vb.y} ${vb.w} ${vb.h}`} role="img" aria-label="Mapa de zonas de amenaza de Barranquilla" onPointerDown={down} onPointerMove={move} onPointerUp={() => { setTimeout(() => { drag.current = null }, 0) }}>
      {SHAPES.map(s => {
        if (s.kind === 'cauce') return <path key={s.key} d={s.d} fill="none" stroke="#2a7fc1" strokeWidth={3} strokeLinecap="round" vectorEffect="non-scaling-stroke"><title>{`Cauce · ${s.p.nombre_zona}`}</title></path>
        const alta = s.p.nivel_amenaza === 'alta', sel = selected === s.p.id_zona
        const col = NIV[zinfo[s.p.id_zona]?.nivel_zona]?.[2] ?? '120,120,120'
        return <path key={s.key} d={s.d} fill={`rgba(${col},${alta ? 0.38 : 0.2})`} stroke={sel ? '#082B59' : alta ? '#b3261e' : '#a98a00'} strokeWidth={sel ? 3.5 : 2} strokeDasharray={alta ? undefined : '6 4'} vectorEffect="non-scaling-stroke" style={{ cursor: 'pointer' }} onClick={() => { if (!drag.current?.moved) onSelect(s.p.id_zona) }}><title>{`${s.p.id_zona} · ${s.p.nombre_zona} · amenaza ${s.p.nivel_amenaza}`}</title></path>
      })}
      {SHAPES.filter(s => s.kind === 'zona' && s.p.nivel_amenaza === 'alta').map(s => <text key={`t${s.key}`} x={s.cx} y={s.cy} textAnchor="middle" fontWeight={700} fill="#22303d" paintOrder="stroke" stroke="#fff" strokeWidth={3} vectorEffect="non-scaling-stroke" style={{ pointerEvents: 'none', fontSize: fs }}>{s.p.id_zona}</text>)}
    </svg>
    <div className="pub-map-ctl">
      <button type="button" aria-label="Acercar" onClick={() => zoom(0.7)}>+</button>
      <button type="button" aria-label="Alejar" onClick={() => zoom(1.4)}>−</button>
      <button type="button" aria-label="Ver toda la ciudad" onClick={() => { if (selected) onSelect(''); else setVb(fitBox(FULL)) }}>⤢</button>
    </div>
    <div className="pub-legend">
      {NIVS.map(n => <span key={n}><em style={{ background: NIV[n][1], opacity: 0.6 }} />Zona: {NIV[n][0]}</span>)}
      <span><s />Cauce</span>
    </div>
  </div>
}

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

export default function PublicoPanel({ tab }: { tab: string }) {
  useEffect(() => { window.scrollTo(0, 0) }, [tab])
  const esMapa = !['barrios', 'alertas-lluvia', 'que-hacer'].includes(tab)
  return <div className="pub-panel">{esMapa && <a className="hero-banner pub-banner" href="#mapa-zonas" aria-label="Explorar el mapa de zonas"><img className="hero-panel-image" src="/images/Banner.jpeg" alt="Prevenir hoy, proteger el mañana. Una Barranquilla más segura, con información inteligente y decisiones oportunas." /></a>}{tab === 'barrios' ? <VistaBarrios /> : tab === 'alertas-lluvia' ? <VistaAlertas /> : tab === 'que-hacer' ? <VistaQueHacer /> : <VistaMapa />}</div>
}
