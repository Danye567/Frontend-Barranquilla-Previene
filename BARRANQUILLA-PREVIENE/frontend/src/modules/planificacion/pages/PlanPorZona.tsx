import { useCallback, useEffect, useState } from 'react'
import { isAxiosError } from 'axios'
import { ArrowRight, Home, RefreshCw, ShieldCheck, TrendingDown, UsersRound, type LucideIcon } from 'lucide-react'
import { generarPlan, obtenerPlan, obtenerSimulacion } from '../services/plan.service'
import type { Medida, PlanZona, TipoAmenaza, TotalesPlan } from '../types/plan.types'
import './plan.css'

const MEDIDAS: Record<Medida, { etiqueta: string; color: string }> = {
  reubicar: { etiqueta: 'Reubicar', color: 'red' },
  mitigar: { etiqueta: 'Mitigar', color: 'orange' },
  vigilar: { etiqueta: 'Vigilar', color: 'yellow' },
  comunicar: { etiqueta: 'Comunicar', color: 'blue' },
}

const AMENAZAS: Record<TipoAmenaza, string> = {
  inundacion: 'Inundación',
  deslizamiento: 'Deslizamiento',
  incendio_forestal: 'Incendio de cobertura vegetal',
}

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
    <span className={`indicator-icon ${color}`}><Icono size={20} /></span>
    <span className="indicator-copy"><strong className={color}>{valor}</strong><small>{texto}</small></span>
  </div>
}

function AntesDespues({ antes, despues }: { antes: number; despues: number }) {
  return <span className="plan-antes-despues">
    {numero(antes)} <ArrowRight size={10} aria-label="pasa a" /> <strong>{numero(despues)}</strong>
  </span>
}

export default function PlanPorZona() {
  const [plan, setPlan] = useState<PlanZona[]>([])
  const [totales, setTotales] = useState<TotalesPlan | null>(null)
  const [cargando, setCargando] = useState(true)
  const [generando, setGenerando] = useState(false)
  const [error, setError] = useState('')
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

  return <section id="plan-prevencion" className="plan-page" aria-labelledby="plan-titulo">
    <header className="section-heading plan-heading">
      <h2 id="plan-titulo"><ShieldCheck size={14} />Plan de prevención por zona</h2>
      <div className="plan-acciones">
        {calculado && <small>Plan generado: {calculado}</small>}
        <button type="button" className="login-button" onClick={generar} disabled={generando || cargando}>
          <RefreshCw size={12} /><span>{generando ? 'Generando…' : plan.length ? 'Volver a generar' : 'Generar plan'}</span>
        </button>
      </div>
    </header>

    {error && <p className="plan-error" role="alert">{error}</p>}
    {cargando && !error && <p className="plan-nota">Cargando el plan…</p>}

    {!cargando && totales && <div className="plan-kpis" aria-label="Resultado de la simulación">
      <Indicador icono={TrendingDown} color="green" valor={`${numero(totales.criticos_que_bajan)} de ${numero(totales.criticos_antes)}`} texto="Inmuebles críticos que bajan de nivel con el plan" />
      <Indicador icono={Home} color="red" valor={`${numero(totales.criticos_antes)} → ${numero(totales.criticos_despues)}`} texto="Inmuebles en riesgo crítico, antes y después" />
      <Indicador icono={UsersRound} color="orange" valor={`${numero(totales.personas_antes)} → ${numero(totales.personas_despues)}`} texto="Personas en riesgo crítico, antes y después" />
      <Indicador icono={ShieldCheck} color="blue" valor={(Object.keys(MEDIDAS) as Medida[]).filter(m => totales.por_medida[m]).map(m => `${totales.por_medida[m]} ${MEDIDAS[m].etiqueta.toLowerCase()}`).join(' · ')} texto="Zonas por medida" />
    </div>}

    {!cargando && !error && plan.length === 0 && <p className="plan-nota">
      Todavía no hay un plan guardado. Primero calcula el riesgo y luego pulsa «Generar plan».
    </p>}

    {plan.length > 0 && <article className="panel plan-panel">
      <div className="plan-tabla-scroll">
        <table className="plan-tabla">
          <caption className="visually-hidden">Zonas en orden de intervención, con su medida y su justificación</caption>
          <thead><tr>
            <th scope="col">Orden</th><th scope="col">Zona</th><th scope="col">Amenaza</th><th scope="col">Medida</th>
            <th scope="col">Inmuebles y personas de la zona</th><th scope="col">Críticos</th><th scope="col">Personas en crítico</th>
            <th scope="col">Justificación</th>
          </tr></thead>
          <tbody>{plan.map(fila => <tr key={fila.id_zona}>
            <td className="plan-orden">{fila.orden}</td>
            <td><strong>{fila.nombre_zona}</strong><small>{fila.id_zona} · {fila.localidad}</small></td>
            <td>{AMENAZAS[fila.tipo_amenaza] ?? fila.tipo_amenaza}</td>
            <td><span className={`status-pill ${MEDIDAS[fila.medida]?.color ?? ''}`}>{MEDIDAS[fila.medida]?.etiqueta ?? fila.medida}</span></td>
            <td>{numero(fila.total_inmuebles)} inmuebles<small>{numero(fila.total_personas)} personas</small></td>
            <td><AntesDespues antes={fila.criticos_antes} despues={fila.criticos_despues} /></td>
            <td><AntesDespues antes={fila.personas_antes} despues={fila.personas_despues} /></td>
            <td className="plan-justificacion">{fila.justificacion}</td>
          </tr>)}</tbody>
        </table>
      </div>
      <p className="plan-nota">
        Las zonas van de más a menos personas en riesgo crítico. La simulación cambia solo los datos que la medida mejoraría
        y vuelve a calcular con el mismo modelo de riesgo. Vigilar y comunicar no bajan el puntaje.
      </p>
    </article>}
  </section>
}
