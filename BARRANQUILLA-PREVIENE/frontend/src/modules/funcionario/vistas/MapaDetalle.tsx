import { useMemo, useState } from 'react'
import MapaInmuebles from '../MapaInmuebles'
import { NIV } from '../../publico/niveles'
import type { Nivel } from '../../publico/niveles'
import { fmt, fmtPuntaje, MED } from '../datos'
import type { Datos, Inmueble } from '../datos'
import { Badge, Barra } from './comunes'
import type { Ctx } from './contexto'
import FiltrosUI from './Filtros'
import KpisDetalle from './KpisDetalle'
import NivelInfo from './NivelInfo'

// Ventana "Mapa y detalle" (también es la de Inicio del panel de oficina).
function Factores({ i }: { i: Inmueble }) {
  const fila = (l: string, v: number | null, c: string) => <div className="fn-row" key={l}><span>{l}</span><Barra pct={(v ?? 0) * 100} color={c} /><span className="v">{v === null ? 'No aplica' : v.toLocaleString('es-CO', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span></div>
  return <>{fila('Amenaza', i.A, '#2a7fc1')}{fila('Vulnerabilidad física', i.VF, '#8a5cc7')}{fila('Vulnerabilidad social', i.VS, '#c75c9b')}{fila('Exposición', i.E, '#d9680b')}</>
}

function Detalle({ d, i, onFicha }: { d: Datos; i: Inmueble | undefined; onFicha: (id: string) => void }) {
  if (!i) return <div className="pub-card"><h2>Detalle del inmueble</h2><p className="pub-muted">Haga clic en un punto del mapa o en una fila de la lista para ver por qué tiene ese puntaje y qué medida se recomienda.</p></div>
  const z = d.zonaPlan[i.z]
  return <div className="pub-card">
    <div className="fn-head"><div className="fn-big" style={{ color: NIV[i.n][1] }}>{fmtPuntaje(i.p)}</div>
      <div><div><Badge n={i.n} /> <span className="pub-muted">posición #{i.pos} de {d.inmuebles.length}</span></div><b>{i.id}</b> · {i.dir}<div className="pub-muted">{i.b} · {i.loc} · {i.z} {z?.nombre_zona}</div></div></div>
    <h3>Por qué tiene este puntaje</h3>
    <p>{i.x || 'Sin explicación guardada.'}</p>
    <h3>Factores del modelo (0–1)</h3><Factores i={i} />
    <p className="pub-muted">Riesgo = Amenaza × (0,5·VF + 0,5·VS) × Exposición. Si la vulnerabilidad social no aplica, se usa solo la física.</p>
    {i.m && <><h3>Medida definida para la zona</h3><p><span className="fn-pill">{MED[i.m][0]}</span> {z?.justificacion ?? MED[i.m][1]}</p>{(i.m === 'mitigar' || i.m === 'reubicar') && <p className="pub-muted">La medida de zona no confirma una selección individual; las obras o reubicaciones se limitan a inmuebles críticos que cumplan los criterios técnicos.{i.n !== 'critico' && ` Este inmueble tiene nivel ${NIV[i.n][0]} y no está priorizado para esa intervención.`}</p>}</>}
    <p>{i.per} persona(s) en {i.hog} hogar(es): {i.men} menor(es) de 5 · {i.may} mayor(es) · {i.dis} con discapacidad</p>
    {i.nuevo && <span className="fn-pill w">Construcción sin visita técnica</span>} {i.est && <span className="fn-pill w">Puntaje incompleto: falta un dato</span>}
    <p style={{ marginTop: 10 }}><button type="button" className="fn-btn" onClick={() => onFicha(i.id)}>Ficha para la familia (imprimible)</button></p>
  </div>
}

export default function VistaMapa({ d, f, setF, lista, sel, setSel, ficha }: Ctx) {
  const personas = useMemo(() => lista.reduce((a, i) => a + i.per, 0), [lista])
  const [nivel, setNivel] = useState<Nivel | null>(null)
  const [ancho, setAncho] = useState(false)
  return <>
    <KpisDetalle d={d} />
    <FiltrosUI d={d} f={f} setF={setF} onNivel={n => { setNivel(n); if (n) setSel(null) }} onInmueble={id => { setSel(id); setNivel(null) }} />
    <div className={`pub-grid ${ancho ? 'fn-ancho' : ''}`}>
      <div><MapaInmuebles ancho={ancho} onAncho={() => setAncho(v => !v)} zonas={d.zonasGeo} puntos={lista} zona={f.zona} focoPuntos={f.loc || f.barrio} seleccionado={sel} foco={f.foco} reinicio={f.reinicio} onPunto={id => { setSel(id); setNivel(null) }} onZona={z => setF({ ...f, zona: z })} />
        <p className="pub-muted fn-cnt" aria-live="polite">{fmt(lista.length)} inmuebles · {fmt(personas)} personas con los filtros actuales. En pantallas táctiles use dos dedos para mover el mapa.</p></div>
      <div className="pub-side">{nivel && f.niv.length === 1 && f.niv[0] === nivel
        ? <NivelInfo d={d} nivel={nivel} onCerrar={() => setNivel(null)} />
        : <Detalle d={d} i={d.inmuebles.find(i => i.id === sel)} onFicha={ficha} />}</div>
    </div>
  </>
}
