import { useCallback, useEffect, useRef, useState, type PointerEvent, type PropsWithChildren } from 'react'
import { BadgeCheck, CircleAlert, FilterX, Layers3, LocateFixed, Maximize, Minus, Plus, TriangleAlert, type LucideIcon } from 'lucide-react'
import geojsonText from './data/zonas_amenaza.geojson?raw'

type Nivel = 'alta' | 'media'
type TipoAmenaza = 'inundacion' | 'deslizamiento' | 'incendio_forestal'
type Punto = [number, number]
type Propiedades = { id_zona: string; nombre_zona: string; tipo_amenaza: TipoAmenaza; fuente: string; localidad: string; barrios: string; umbral_lluvia_mm_h?: number | null; nivel_amenaza?: Nivel; elemento: 'zona' | 'cauce' }
type Figura = { type: 'Feature'; properties: Propiedades; geometry: { type: 'Polygon'; coordinates: Punto[][] } | { type: 'LineString'; coordinates: Punto[] } }
type Zona = { id_zona: string; nombre_zona: string; tipo_amenaza: TipoAmenaza; fuente: string; localidad: string; barrios: string; umbral_lluvia_mm_h: number | null; niveles: Nivel[] }
type Caja = { x: number; y: number; w: number; h: number }

const FIGURAS = (JSON.parse(geojsonText) as { features: Figura[] }).features
const porId = new Map<string, Zona>()
for (const figura of FIGURAS) {
  if (figura.geometry.type !== 'Polygon' || figura.properties.elemento !== 'zona') continue
  const p = figura.properties
  const zona = porId.get(p.id_zona)
  if (zona) { if (p.nivel_amenaza && !zona.niveles.includes(p.nivel_amenaza)) zona.niveles.push(p.nivel_amenaza); continue }
  porId.set(p.id_zona, { id_zona: p.id_zona, nombre_zona: p.nombre_zona, tipo_amenaza: p.tipo_amenaza, fuente: p.fuente, localidad: p.localidad, barrios: p.barrios, umbral_lluvia_mm_h: p.umbral_lluvia_mm_h ?? null, niveles: p.nivel_amenaza ? [p.nivel_amenaza] : [] })
}
const ZONAS = [...porId.values()]
const TIPO: Record<TipoAmenaza, string> = { inundacion: 'Inundación', deslizamiento: 'Deslizamiento', incendio_forestal: 'Incendio de cobertura vegetal' }
const NIV_META: Record<Nivel, { label: string; fill: string; fillSel: string; stroke: string; badge: string }> = {
  alta: { label: 'Alta', fill: 'rgba(229,57,53,.28)', fillSel: 'rgba(229,57,53,.45)', stroke: '#B71C1C', badge: 'bg-on-high-risk-surface text-on-primary' },
  media: { label: 'Media', fill: 'rgba(255,204,35,.3)', fillSel: 'rgba(255,204,35,.48)', stroke: '#B28900', badge: 'bg-accent text-on-accent' },
}
const ZONA_POR_ID = new Map(ZONAS.map(z => [z.id_zona, z]))
const puntosDeFigura = (f: Figura): Punto[] => f.geometry.type === 'Polygon' ? f.geometry.coordinates.flat() : f.geometry.coordinates
const TODOS_LOS_PUNTOS = FIGURAS.flatMap(puntosDeFigura)
const LON = TODOS_LOS_PUNTOS.map(p => p[0]); const LAT = TODOS_LOS_PUNTOS.map(p => p[1])
const B = { lo: Math.min(...LON), hi: Math.max(...LON), la: Math.min(...LAT), ha: Math.max(...LAT) }
const KX = Math.cos(((B.la + B.ha) / 2) * Math.PI / 180)
const PX = (lon: number) => (lon - B.lo) * KX * 1e5
const PY = (lat: number) => (B.ha - lat) * 1e5
const FULL: Caja = { x: -900, y: -700, w: PX(B.hi) + 1800, h: PY(B.la) + 1400 }
const trazo = (pts: Punto[]) => 'M' + pts.map(([lon, lat]) => `${PX(lon).toFixed(0)} ${PY(lat).toFixed(0)}`).join('L')
function cajaZona(id: string): Caja {
  const pts = FIGURAS.filter(f => f.properties.id_zona === id).flatMap(puntosDeFigura)
  const xs = pts.map(p => PX(p[0])); const ys = pts.map(p => PY(p[1]))
  const x = Math.min(...xs); const y = Math.min(...ys); const w = Math.max(...xs) - x; const h = Math.max(...ys) - y; const m = Math.max(w, h) * .16
  return { x: x - m, y: y - m, w: w + 2 * m, h: h + 2 * m }
}
const ETIQUETAS = FIGURAS.flatMap(f => {
  if (f.geometry.type !== 'Polygon' || f.properties.nivel_amenaza !== 'alta') return []
  const ring = f.geometry.coordinates[0] ?? []
  if (!ring.length) return []
  return [{ id: f.properties.id_zona, x: ring.reduce((a,p) => a + PX(p[0]),0) / ring.length, y: ring.reduce((a,p) => a + PY(p[1]),0) / ring.length }]
})

const ICONOS: Record<string, LucideIcon> = { layers: Layers3, warning: TriangleAlert, priority_high: CircleAlert, verified_user: BadgeCheck, add: Plus, remove: Minus, my_location: LocateFixed, fullscreen: Maximize, filter_alt_off: FilterX }
function Icon({ name, className = '', filled = false }: { name: string; className?: string; filled?: boolean }) {
  const Glyph = ICONOS[name] ?? CircleAlert
  return <Glyph aria-hidden="true" className={className} fill={filled ? 'currentColor' : 'none'} strokeWidth={1.8} />
}
function Card({ className = '', children }: PropsWithChildren<{ className?: string }>) {
  return <div className={`rounded-md border border-outline bg-surface p-gutter-lg shadow-sm ${className}`}>{children}</div>
}
const CLASE_CONTROL = 'w-9 h-9 rounded bg-surface border border-outline text-primary shadow-sm hover:bg-ice-blue focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary flex items-center justify-center'

function Mapa({ visibles, nivelesVisibles, seleccion, foco, onSeleccionar }: { visibles: Set<string>; nivelesVisibles: Set<Nivel>; seleccion: string | null; foco: Caja | null; onSeleccionar: (id: string) => void }) {
  const contenedor = useRef<HTMLDivElement>(null); const svg = useRef<SVGSVGElement>(null)
  const arrastre = useRef<{ x: number; y: number; vista: Caja; movido: boolean } | null>(null); const huboArrastre = useRef(false)
  const [vista, setVista] = useState<Caja>(FULL); const [ancho, setAncho] = useState(800)
  const ajustar = useCallback((caja: Caja) => {
    const el = svg.current; const ratio = (el?.clientWidth || 800) / (el?.clientHeight || 600)
    const w = caja.w / caja.h < ratio ? caja.h * ratio : caja.w; const h = caja.w / caja.h < ratio ? caja.h : caja.w / ratio
    setVista({ x: caja.x - (w - caja.w) / 2, y: caja.y - (h - caja.h) / 2, w, h })
  }, [])
  const zoom = useCallback((factor: number, cx?: number, cy?: number) => setVista(v => {
    const x = cx ?? v.x + v.w / 2; const y = cy ?? v.y + v.h / 2
    return { x: x - (x - v.x) * factor, y: y - (y - v.y) * factor, w: v.w * factor, h: v.h * factor }
  }), [])
  useEffect(() => ajustar(foco ?? FULL), [foco, ajustar])
  useEffect(() => {
    const el = svg.current; if (!el) return
    const observer = new ResizeObserver(() => setAncho(el.clientWidth || 800)); observer.observe(el)
    const wheel = (e: WheelEvent) => { e.preventDefault(); const matrix = el.getScreenCTM(); if (!matrix) return; const p = new DOMPoint(e.clientX,e.clientY).matrixTransform(matrix.inverse()); zoom(e.deltaY < 0 ? .8 : 1.25,p.x,p.y) }
    el.addEventListener('wheel', wheel, { passive: false }); return () => { observer.disconnect(); el.removeEventListener('wheel', wheel) }
  }, [zoom])
  const pointerDown = (e: PointerEvent<SVGSVGElement>) => { huboArrastre.current = false; arrastre.current = { x:e.clientX,y:e.clientY,vista,movido:false } }
  const pointerMove = (e: PointerEvent<SVGSVGElement>) => {
    const a = arrastre.current; if (!a) return; const dx = e.clientX-a.x; const dy=e.clientY-a.y
    if (!a.movido) { if (Math.abs(dx)+Math.abs(dy)<=4) return; a.movido=huboArrastre.current=true; e.currentTarget.setPointerCapture(e.pointerId) }
    const scale=a.vista.w/(e.currentTarget.clientWidth||800); setVista({...a.vista,x:a.vista.x-dx*scale,y:a.vista.y-dy*scale})
  }
  const fullscreen = () => { if(document.fullscreenElement) void document.exitFullscreen(); else void contenedor.current?.requestFullscreen?.().catch(()=>ajustar(FULL)) }
  return <div ref={contenedor} className="relative bg-surface rounded-md border border-outline shadow-sm overflow-hidden h-[540px] lg:h-[620px]">
    <svg ref={svg} viewBox={`${vista.x} ${vista.y} ${vista.w} ${vista.h}`} className="block w-full h-full bg-background cursor-grab active:cursor-grabbing touch-none" role="img" aria-label="Mapa geográfico de zonas de amenaza en Barranquilla" onPointerDown={pointerDown} onPointerMove={pointerMove} onPointerUp={()=>{arrastre.current=null}} onPointerCancel={()=>{arrastre.current=null}} onPointerLeave={()=>{arrastre.current=null}}>
      {FIGURAS.map((f,i)=>{
        if(f.geometry.type!=='Polygon'||!visibles.has(f.properties.id_zona)||!f.properties.nivel_amenaza||!nivelesVisibles.has(f.properties.nivel_amenaza)) return null
        const nivel=f.properties.nivel_amenaza; const meta=NIV_META[nivel]; const active=seleccion===f.properties.id_zona
        return <path key={i} data-zona={f.properties.id_zona} d={`${trazo(f.geometry.coordinates[0]??[])}Z`} fill={active?meta.fillSel:meta.fill} stroke={active?'#082B59':meta.stroke} strokeWidth={active?3:1.8} vectorEffect="non-scaling-stroke" className="cursor-pointer" onClick={()=>{if(!huboArrastre.current)onSeleccionar(f.properties.id_zona)}}><title>{`${f.properties.id_zona} · ${f.properties.nombre_zona} (${meta.label})`}</title></path>
      })}
      {FIGURAS.map((f,i)=>f.geometry.type==='LineString'&&visibles.has(f.properties.id_zona)?<path key={`line-${i}`} d={trazo(f.geometry.coordinates)} fill="none" stroke="#0756B9" strokeWidth={3} strokeLinecap="round" vectorEffect="non-scaling-stroke"><title>{`Cauce · ${f.properties.nombre_zona}`}</title></path>:null)}
      {nivelesVisibles.has('alta')&&ETIQUETAS.filter(e=>visibles.has(e.id)).map(e=><text key={e.id} x={e.x} y={e.y} textAnchor="middle" dominantBaseline="central" fontWeight={700} fill="#082B59" paintOrder="stroke" stroke="rgba(255,255,255,.92)" strokeWidth={4} vectorEffect="non-scaling-stroke" pointerEvents="none" style={{fontSize:11.5*vista.w/ancho}}>{e.id}</text>)}
    </svg>
    <div className="absolute top-gutter-md right-gutter-md z-10 flex flex-col gap-gutter-xs">{[
      {label:'Acercar mapa',icon:'add',action:()=>zoom(.72)},{label:'Alejar mapa',icon:'remove',action:()=>zoom(1.38)},{label:'Centrar mapa',icon:'my_location',action:()=>ajustar(FULL)},{label:'Pantalla completa',icon:'fullscreen',action:fullscreen},
    ].map(c=><button key={c.label} type="button" aria-label={c.label} title={c.label} onClick={c.action} className={CLASE_CONTROL}><Icon name={c.icon} className="text-[20px]" /></button>)}</div>
    <div aria-label="Leyenda de niveles de amenaza" className="absolute bottom-gutter-md left-gutter-md z-10 bg-surface/95 border border-outline rounded-md px-gutter-md py-gutter-sm shadow-sm flex flex-col gap-gutter-xs">{Object.values(NIV_META).map(m=><div key={m.label} className="flex items-center gap-gutter-sm"><span className="inline-block w-3.5 h-3 rounded-sm border" style={{background:m.fill,borderColor:m.stroke}}/><span className="font-label text-label-md text-primary">Amenaza {m.label.toLowerCase()}</span></div>)}<div className="flex items-center gap-gutter-sm pt-gutter-xs border-t border-outline"><span className="inline-block w-4 h-0.5 bg-secondary"/><span className="font-label text-label-md text-primary">Cauce</span></div></div>
  </div>
}

function Etiqueta({nivel}:{nivel:Nivel}) { return <span className={`inline-flex shrink-0 items-center px-gutter-md py-gutter-xs rounded-full font-label text-label-md ${NIV_META[nivel].badge}`}>{NIV_META[nivel].label}</span> }
function Panel({zonas,seleccion,onSeleccionar}:{zonas:Zona[];seleccion:string|null;onSeleccionar:(id:string)=>void}) {
  const fila=useRef<HTMLTableRowElement>(null); const detalle=seleccion?ZONA_POR_ID.get(seleccion):undefined
  useEffect(()=>{fila.current?.scrollIntoView({block:'nearest',behavior:'smooth'})},[seleccion])
  return <aside aria-label="Listado de zonas de amenaza" className="bg-surface rounded-md border border-outline shadow-sm flex flex-col lg:h-[620px] overflow-hidden">
    <header className="px-gutter-xl py-gutter-lg border-b border-outline flex items-center justify-between gap-gutter-sm shrink-0"><div className="flex items-center gap-gutter-sm"><Icon name="layers" filled className="text-secondary text-[20px]"/><h2 className="font-title text-title-md text-primary">Zonas de amenaza</h2></div><span className="font-label text-label-md text-on-surface-variant tabular-nums">{zonas.length} {zonas.length===1?'zona':'zonas'}</span></header>
    <div className="flex-1 overflow-y-auto"><table className="w-full text-left border-collapse"><thead className="sticky top-0 z-10 bg-surface border-b border-outline"><tr className="font-label text-label-md text-on-surface-variant uppercase tracking-wide"><th className="py-gutter-md px-gutter-lg">Zona</th><th className="py-gutter-md px-gutter-sm">Nivel</th><th className="py-gutter-md px-gutter-lg text-right">Umbral lluvia</th></tr></thead><tbody className="divide-y divide-outline">
      {zonas.length===0&&<tr><td colSpan={3} className="py-gutter-2xl px-gutter-lg text-center font-body text-body-md text-on-surface-variant">No hay zonas que coincidan con los filtros seleccionados.</td></tr>}
      {zonas.map(z=><tr key={z.id_zona} ref={z.id_zona===seleccion?fila:undefined} tabIndex={0} aria-selected={z.id_zona===seleccion} onClick={()=>onSeleccionar(z.id_zona)} onKeyDown={e=>{if(e.key==='Enter')onSeleccionar(z.id_zona)}} className={`cursor-pointer border-l-4 ${z.id_zona===seleccion?'bg-ice-blue border-l-secondary':'border-l-transparent hover:bg-ice-blue/60'}`}>
        <td className="py-gutter-md px-gutter-lg"><p className="font-title text-title-sm text-primary"><span className="font-mono text-mono-sm text-secondary mr-gutter-xs">{z.id_zona}</span>{z.nombre_zona}</p><p className="font-body text-body-sm text-on-surface-variant">{TIPO[z.tipo_amenaza]} · {z.localidad}</p></td>
        <td className="py-gutter-md px-gutter-sm"><div className="flex flex-wrap gap-1">{z.niveles.map(n=><Etiqueta key={n} nivel={n}/>)}</div></td>
        <td className="py-gutter-md px-gutter-lg text-right font-label text-label-md text-primary tabular-nums">{z.umbral_lluvia_mm_h==null?'—':`${z.umbral_lluvia_mm_h} mm/h`}</td>
      </tr>)}
    </tbody></table></div>
    <div className="px-gutter-xl py-gutter-md bg-background border-t border-outline shrink-0">{detalle?<div className="min-w-0"><p className="font-title text-title-sm text-primary">{detalle.id_zona} · {detalle.nombre_zona}</p><p className="font-body text-body-sm text-on-surface-variant">{detalle.localidad} · {TIPO[detalle.tipo_amenaza]} · {detalle.barrios}</p><p className="font-body text-body-sm text-on-surface-variant">Fuente cartográfica: {detalle.fuente}{detalle.umbral_lluvia_mm_h==null?'':` · Umbral: ${detalle.umbral_lluvia_mm_h} mm/h`}</p></div>:<p className="font-body text-body-sm text-on-surface-variant">Seleccione una zona en el mapa o en la tabla para inspeccionar sus datos cartográficos.</p>}</div>
  </aside>
}

const SELECT='rounded bg-surface border border-outline px-gutter-md py-gutter-xs font-body text-body-sm text-on-surface focus:border-secondary focus:ring-secondary'
export default function MapaRiesgos() {
  const [tipo,setTipo]=useState<TipoAmenaza|'todas'>('todas'); const [nivel,setNivel]=useState<Nivel|'todos'>('todos'); const [seleccion,setSeleccion]=useState<string|null>(null); const [foco,setFoco]=useState<Caja|null>(null)
  const filtradas=ZONAS.filter(z=>(tipo==='todas'||z.tipo_amenaza===tipo)&&(nivel==='todos'||z.niveles.includes(nivel)))
  const visibles=new Set(filtradas.map(z=>z.id_zona)); const nivelesVisibles=new Set<Nivel>(nivel==='todos'?['alta','media']:[nivel]); const seleccionVisible=seleccion&&visibles.has(seleccion)?seleccion:null
  const cuenta=(n:Nivel)=>FIGURAS.filter(f=>f.geometry.type==='Polygon'&&f.properties.nivel_amenaza===n&&visibles.has(f.properties.id_zona)).length
  const cauces=FIGURAS.filter(f=>f.geometry.type==='LineString'&&visibles.has(f.properties.id_zona)).length
  const kpis=[
    {label:'Zonas identificadas',valor:filtradas.length,icon:'layers',fondo:'bg-ice-blue text-secondary',color:'text-primary'},
    {label:'Polígonos de amenaza alta',valor:cuenta('alta'),icon:'warning',fondo:'bg-critical-surface text-critical-red',color:'text-on-critical-surface'},
    {label:'Polígonos de amenaza media',valor:cuenta('media'),icon:'priority_high',fondo:'bg-high-risk-surface text-high-risk-orange',color:'text-on-high-risk-surface'},
    {label:'Cauces cartografiados',valor:cauces,icon:'verified_user',fondo:'bg-low-risk-surface text-low-risk-green',color:'text-on-low-risk-surface'},
  ]
  const limpiar=()=>{setTipo('todas');setNivel('todos');setSeleccion(null);setFoco(FULL)}
  return <main id="mapa-riesgos" className="flex-1 p-gutter-lg md:p-gutter-2xl xl:p-section flex flex-col gap-gutter-lg">
    <section className="flex flex-col gap-gutter-xs"><div className="flex items-center gap-gutter-sm"><span className="inline-flex px-gutter-md py-gutter-xs rounded-full bg-ice-blue text-on-ice-blue font-label text-label-md">Visor cartográfico GIS</span><span className="font-body text-body-sm text-on-surface-variant">GeoJSON de zonas de amenaza</span></div><h1 className="font-headline text-headline-lg text-primary">Mapa de Zonas de Amenaza</h1><p className="font-body text-body-md text-on-surface-variant">Visualización territorial de amenazas identificadas</p></section>
    <section aria-label="Indicadores de zonas de amenaza" className="grid grid-cols-2 lg:grid-cols-4 gap-gutter-md">{kpis.map(k=><Card key={k.label} className="flex items-center gap-gutter-md"><div className={`w-10 h-10 rounded-md flex items-center justify-center shrink-0 ${k.fondo}`}><Icon name={k.icon} filled className="text-[20px]"/></div><div className="min-w-0"><p className={`font-headline text-headline-lg tabular-nums ${k.color}`}>{k.valor}</p><p className="font-body text-body-sm text-on-surface-variant">{k.label}</p></div></Card>)}</section>
    <section aria-label="Filtros territoriales" className="bg-surface rounded-md border border-outline px-gutter-lg py-gutter-md shadow-sm flex flex-wrap items-end justify-between gap-gutter-md"><div className="flex flex-wrap items-end gap-gutter-lg">
      <label className="flex flex-col gap-gutter-xs font-label text-label-md text-on-surface-variant">Tipo de amenaza<select className={SELECT} value={tipo} onChange={e=>setTipo(e.target.value as TipoAmenaza|'todas')}><option value="todas">Todas</option><option value="inundacion">Inundación</option><option value="deslizamiento">Deslizamiento</option><option value="incendio_forestal">Incendio forestal</option></select></label>
      <label className="flex flex-col gap-gutter-xs font-label text-label-md text-on-surface-variant">Nivel de amenaza<select className={SELECT} value={nivel} onChange={e=>setNivel(e.target.value as Nivel|'todos')}><option value="todos">Todos</option><option value="alta">Alta</option><option value="media">Media</option></select></label>
    </div><button type="button" onClick={limpiar} className="inline-flex items-center gap-gutter-xs px-gutter-lg py-gutter-xs rounded-full bg-background border border-outline text-primary hover:bg-ice-blue font-label text-label-md"><Icon name="filter_alt_off" className="text-[16px]"/>Limpiar filtros</button></section>
    <section aria-label="Mapa interactivo y listado de zonas de amenaza" className="grid grid-cols-1 lg:grid-cols-[1.5fr_1fr] gap-gutter-xl"><Mapa visibles={visibles} nivelesVisibles={nivelesVisibles} seleccion={seleccionVisible} foco={foco} onSeleccionar={id=>setSeleccion(id)}/><Panel zonas={filtradas} seleccion={seleccionVisible} onSeleccionar={id=>{setSeleccion(id);setFoco(cajaZona(id))}}/></section>
  </main>
}
