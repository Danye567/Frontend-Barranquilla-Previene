import { Fragment, useCallback, useEffect, useState } from 'react'
import { isAxiosError } from 'axios'
import { ChevronDown, ChevronUp, Home, RefreshCw, ShieldCheck, TrendingDown, UsersRound, type LucideIcon } from 'lucide-react'
import { MED, useDatos } from '../../funcionario/datos'
import { generarPlan, obtenerPlan, obtenerSimulacion } from '../services/plan.service'
import type { Medida, PlanZona, TipoAmenaza, TotalesPlan } from '../types/plan.types'
import './plan.css'

// Colores de cada medida (clases de status-pill en dashboard.css).
const COLOR: Record<Medida, string> = { reubicar: 'red', mitigar: 'orange', vigilar: 'yellow', comunicar: 'blue' }
const ORDEN_MEDIDAS: Medida[] = ['mitigar', 'reubicar', 'vigilar', 'comunicar']

const AMENAZAS: Record<TipoAmenaza, string> = {
  inundacion: 'Inundación',
  deslizamiento: 'Deslizamiento',
  incendio_forestal: 'Incendio de cobertura vegetal',
}

// Las primeras zonas del orden se marcan como el punto de partida.
const PRIMERAS = 3

const numero = (n: number) => n.toLocaleString('es-CO')

function mensajeDeError(err: unknown): string {
  const estado = isAxiosError(err) ? err.response?.status : undefined
  if (estado === 403) return 'Tu perfil no tiene acceso al plan.'
  if (estado === 401) return 'Tu sesión terminó. Vuelve a iniciar sesión.'
  const detalle = isAxiosError(err) ? err.response?.data?.error?.detail ?? err.response?.data?.detail : undefined
  return typeof detalle === 'string' ? detalle : 'No se pudo conectar con el servidor. Inténtalo de nuevo.'
}

function Indicador({ icono: Icono, color, valor, texto }: { icono: LucideIcon; color: string; valor: string; texto: string }) {
  return <div className="indicator-card plan-kpi">
    <span className={`indicator-icon ${color}`}><Icono size={22} /></span>
    <span className="indicator-copy"><strong className={color}>{valor}</strong><small>{texto}</small></span>
  </div>
}

function AntesDespues({ antes, despues }: { antes: number; despues: number }) {
  return <span className="plan-antes-despues">
    {numero(antes)} <span aria-label="pasa a">→</span> <strong>{numero(despues)}</strong>
  </span>
}

function PildoraMedida({ medida }: { medida: Medida }) {
  return <span className={`status-pill ${COLOR[medida] ?? ''}`}>{MED[medida]?.[0] ?? medida}</span>
}

const decimal = (n: number) => n.toLocaleString('es-CO', { maximumFractionDigits: 1 })
const cuenta = (n: number, uno: string, varios: string) => `${numero(n)} ${n === 1 ? uno : varios}`

// Inmuebles en riesgo crítico de una zona. Usa la misma descarga del panel (datos.ts:
// /api/riesgos y /api/mapa), que se pide la primera vez que se abre una zona y se reutiliza.
// El servidor da cuántos críticos bajan en la zona, no cuáles: por eso no se marca uno por uno.
function InmueblesCriticos({ zona }: { zona: PlanZona }) {
  const { datos, error } = useDatos()
  if (error) return <p className="plan-error" role="alert">{error}</p>
  if (!datos) return <p className="plan-nota" role="status">Cargando los inmuebles de la zona…</p>
  const criticos = datos.inmuebles.filter(i => i.z === zona.id_zona && i.n === 'critico').sort((a, b) => a.pos - b.pos)
  if (criticos.length === 0) return <p className="plan-nota">Esta zona no tiene inmuebles en riesgo crítico.</p>
  const salen = zona.criticos_antes - zona.criticos_despues
  return <div className="plan-inmuebles">
    <h4>Inmuebles en riesgo crítico de la zona ({criticos.length})</h4>
    <p className="plan-inmuebles-resumen">
      Con la medida, <b>{numero(salen)} de {numero(zona.criticos_antes)}</b> salen de riesgo crítico.
      <small> El servidor entrega el total de la zona; todavía no indica cuáles son.</small>
    </p>
    <div className="plan-tabla-scroll">
      <table className="plan-inmuebles-tabla">
        <caption className="visually-hidden">Inmuebles en riesgo crítico de {zona.nombre_zona}, de mayor a menor puntaje</caption>
        <thead><tr>
          <th scope="col">Posición</th><th scope="col">Inmueble</th><th scope="col">Puntaje</th>
          <th scope="col">Personas</th><th scope="col">Qué subió el riesgo</th>
        </tr></thead>
        <tbody>{criticos.map(i => {
          const vulnerables = [
            i.men > 0 && cuenta(i.men, 'menor de 5 años', 'menores de 5 años'),
            i.may > 0 && cuenta(i.may, 'adulto mayor', 'adultos mayores'),
            i.dis > 0 && cuenta(i.dis, 'persona con discapacidad', 'personas con discapacidad'),
          ].filter(Boolean)
          return <tr key={i.id}>
            <td className="plan-pos">#{numero(i.pos)}</td>
            <td>
              <strong>{i.id}</strong>
              <small>{i.dir} · {i.b}</small>
              {(i.est || i.nuevo) && <span className="plan-avisos">
                {i.est && <span className="status-pill yellow">Puntaje incompleto</span>}
                {i.nuevo && <span className="status-pill blue">Construcción sin visita</span>}
              </span>}
            </td>
            <td className="plan-puntaje">{decimal(i.p)}<small>de 100</small></td>
            <td>{cuenta(i.per, 'persona', 'personas')}{vulnerables.length > 0 && <small>{vulnerables.join(' · ')}</small>}</td>
            <td className="plan-explicacion">{i.x || 'Sin explicación registrada.'}</td>
          </tr>
        })}</tbody>
      </table>
    </div>
  </div>
}

export default function PlanPorZona() {
  const [plan, setPlan] = useState<PlanZona[]>([])
  const [totales, setTotales] = useState<TotalesPlan | null>(null)
  const [cargando, setCargando] = useState(true)
  const [generando, setGenerando] = useState(false)
  const [error, setError] = useState('')
  const [abierta, setAbierta] = useState<string | null>(null)
  // Filtros de la tabla: null es "todas".
  const [medidaFiltro, setMedidaFiltro] = useState<Medida | null>(null)
  const [amenazaFiltro, setAmenazaFiltro] = useState<TipoAmenaza | null>(null)
  // Cada vez que cambia, se vuelven a pedir el plan y la simulación.
  const [version, setVersion] = useState(0)

  useEffect(() => {
    let activo = true
    Promise.all([obtenerPlan(), obtenerSimulacion()])
      .then(([respuestaPlan, simulacion]) => {
        if (!activo) return
        setPlan(respuestaPlan.data); setTotales(simulacion.totales); setError('')
      })
      .catch(err => { if (activo) setError(mensajeDeError(err)) })
      .finally(() => { if (activo) setCargando(false) })
    return () => { activo = false }
  }, [version])

  const generar = useCallback(async () => {
    setGenerando(true); setError('')
    try { await generarPlan(); setCargando(true); setVersion(v => v + 1) }
    catch (err) { setError(mensajeDeError(err)) }
    finally { setGenerando(false) }
  }, [])

  const calculado = plan[0]?.calculado_en ? new Date(plan[0].calculado_en).toLocaleString('es-CO') : null
  const medidasUsadas = ORDEN_MEDIDAS.filter(m => totales?.por_medida[m] || plan.some(z => z.medida === m))
  const amenazasUsadas = (Object.keys(AMENAZAS) as TipoAmenaza[]).filter(a => plan.some(z => z.tipo_amenaza === a))
  const visibles = plan.filter(z => (!medidaFiltro || z.medida === medidaFiltro) && (!amenazaFiltro || z.tipo_amenaza === amenazaFiltro))
  const hayFiltro = medidaFiltro !== null || amenazaFiltro !== null

  return <section id="plan-prevencion" className="plan-page" aria-labelledby="plan-titulo">
    <header className="plan-cabecera">
      <div>
        <h2 id="plan-titulo"><ShieldCheck size={20} />Plan de prevención por zona</h2>
        <p className="plan-pregunta">¿Dónde intervenir primero, con qué medida y en qué orden?</p>
      </div>
      <div className="plan-acciones">
        {calculado && <small>Plan generado: {calculado}</small>}
        <button type="button" className="login-button" onClick={generar} disabled={generando || cargando}>
          <RefreshCw size={14} /><span>{generando ? 'Generando…' : plan.length ? 'Volver a generar' : 'Generar plan'}</span>
        </button>
      </div>
    </header>

    {error && <p className="plan-error" role="alert">{error}</p>}
    {cargando && !error && <p className="plan-nota">Cargando el plan…</p>}

    {!cargando && totales && <>
      <p className="plan-resultado">
        Si se ejecuta el plan, <strong>{numero(totales.criticos_que_bajan)} de {numero(totales.criticos_antes)}</strong> inmuebles
        críticos dejan de serlo y las personas en riesgo crítico bajan
        de <strong>{numero(totales.personas_antes)}</strong> a <strong>{numero(totales.personas_despues)}</strong>.
      </p>
      <div className="plan-kpis" aria-label="Resultado de la simulación">
        <Indicador icono={TrendingDown} color="green" valor={`${numero(totales.criticos_que_bajan)} de ${numero(totales.criticos_antes)}`} texto="inmuebles críticos que bajan de nivel" />
        <Indicador icono={Home} color="red" valor={`${numero(totales.criticos_antes)} → ${numero(totales.criticos_despues)}`} texto="inmuebles en riesgo crítico, antes y después" />
        <Indicador icono={UsersRound} color="orange" valor={`${numero(totales.personas_antes)} → ${numero(totales.personas_despues)}`} texto="personas en riesgo crítico, antes y después" />
        <Indicador icono={ShieldCheck} color="blue" valor={`${numero(totales.total_zonas)} zonas`} texto={medidasUsadas.filter(m => totales.por_medida[m]).map(m => `${totales.por_medida[m]} ${MED[m][0].toLowerCase()}`).join(' · ')} />
      </div>
    </>}

    {!cargando && !error && plan.length === 0 && <p className="plan-nota">
      Todavía no hay un plan guardado. Primero calcula el riesgo y luego pulsa «Generar plan».
    </p>}

    {plan.length > 0 && <>
      <article className="panel plan-guia" aria-labelledby="plan-guia-titulo">
        <h3 id="plan-guia-titulo">Cómo leer el plan</h3>
        <ol className="plan-pasos">
          <li><b>Siga el orden.</b> Las zonas van de más a menos personas en riesgo crítico: empiece por la 1.</li>
          <li><b>Aplique la medida de la zona.</b> Es la que saca más personas de riesgo crítico.</li>
          <li><b>Revise el detalle.</b> Pulse «Ver detalle» para leer por qué se eligió la medida y ver los inmuebles críticos de la zona.</li>
          <li><b>Filtre.</b> Toque una medida o una amenaza para ver solo esas zonas.</li>
        </ol>
        <ul className="plan-medidas">
          {medidasUsadas.map(m => <li key={m}>
            <button type="button" className={`plan-medida-boton${medidaFiltro === m ? ' activo' : ''}`} aria-pressed={medidaFiltro === m}
              onClick={() => setMedidaFiltro(medidaFiltro === m ? null : m)}>
              <PildoraMedida medida={m} /><span className="plan-medida-cuenta">{(n => `${n} ${n === 1 ? 'zona' : 'zonas'}`)(plan.filter(z => z.medida === m).length)}</span>
            </button>
            <span>{MED[m][1]}</span>
          </li>)}
        </ul>
      </article>

      <article className="panel plan-panel">
        <div className="plan-filtros" role="group" aria-label="Filtrar zonas">
          <span className="plan-filtros-titulo">Amenaza:</span>
          <button type="button" className={`plan-chip${amenazaFiltro === null ? ' activo' : ''}`} aria-pressed={amenazaFiltro === null}
            onClick={() => setAmenazaFiltro(null)}>Todas</button>
          {amenazasUsadas.map(a => <button key={a} type="button" className={`plan-chip${amenazaFiltro === a ? ' activo' : ''}`} aria-pressed={amenazaFiltro === a}
            onClick={() => setAmenazaFiltro(amenazaFiltro === a ? null : a)}>{AMENAZAS[a]}</button>)}
          <span className="plan-filtros-cuenta" aria-live="polite">
            Mostrando {visibles.length} de {plan.length} zonas{medidaFiltro && <> · medida: <b>{MED[medidaFiltro][0]}</b></>}
          </span>
          {hayFiltro && <button type="button" className="plan-quitar" onClick={() => { setMedidaFiltro(null); setAmenazaFiltro(null) }}>Quitar filtros</button>}
        </div>
        <div className="plan-tabla-scroll">
          <table className="plan-tabla">
            <caption className="visually-hidden">Zonas en orden de intervención, con su medida, su impacto y su justificación</caption>
            <thead><tr>
              <th scope="col">Orden</th><th scope="col">Zona</th><th scope="col">Medida</th><th scope="col">Impacto</th>
              <th scope="col">Críticos</th><th scope="col">Personas en crítico</th><th scope="col"><span className="visually-hidden">Justificación</span></th>
            </tr></thead>
            <tbody>{visibles.length === 0 && <tr><td colSpan={7} className="plan-vacio">Ninguna zona cumple los dos filtros. Pulse «Quitar filtros».</td></tr>}
            {visibles.map(fila => {
              const primera = fila.orden <= PRIMERAS
              const salen = fila.criticos_antes - fila.criticos_despues
              const verPorQue = abierta === fila.id_zona
              return <Fragment key={fila.id_zona}>
                <tr className={primera ? 'plan-fila-primera' : undefined}>
                  <td className="plan-orden">{fila.orden}{primera && <small>Empiece aquí</small>}</td>
                  <td>
                    <strong>{fila.nombre_zona}</strong>
                    <small>{AMENAZAS[fila.tipo_amenaza] ?? fila.tipo_amenaza} · {fila.localidad} · {fila.id_zona}</small>
                    <small>{numero(fila.total_inmuebles)} inmuebles · {numero(fila.total_personas)} personas en la zona</small>
                  </td>
                  <td><PildoraMedida medida={fila.medida} /></td>
                  <td className="plan-impacto">
                    {fila.criticos_antes === 0 ? 'Sin críticos' : <>Salen <strong>{numero(salen)}</strong> de {numero(fila.criticos_antes)}</>}
                    {fila.criticos_antes > 0 && <small>inmuebles críticos</small>}
                  </td>
                  <td><AntesDespues antes={fila.criticos_antes} despues={fila.criticos_despues} /></td>
                  <td><AntesDespues antes={fila.personas_antes} despues={fila.personas_despues} /></td>
                  <td>
                    <button type="button" className="plan-ver" aria-expanded={verPorQue} aria-controls={`porque-${fila.id_zona}`}
                      onClick={() => setAbierta(verPorQue ? null : fila.id_zona)}>
                      {verPorQue ? <>Cerrar <ChevronUp size={14} /></> : <>Ver detalle <ChevronDown size={14} /></>}
                    </button>
                  </td>
                </tr>
                {verPorQue && <tr className="plan-porque" id={`porque-${fila.id_zona}`}>
                  <td colSpan={7}>
                    <p className="plan-justificacion-texto"><b>Por qué esta medida:</b> {fila.justificacion}</p>
                    <InmueblesCriticos zona={fila} />
                  </td>
                </tr>}
              </Fragment>
            })}</tbody>
          </table>
        </div>
        <p className="plan-nota">
          La simulación cambia solo los datos que la medida mejoraría y vuelve a calcular con el mismo modelo de riesgo.
          Vigilar y comunicar no bajan el puntaje.
        </p>
      </article>
    </>}
  </section>
}
