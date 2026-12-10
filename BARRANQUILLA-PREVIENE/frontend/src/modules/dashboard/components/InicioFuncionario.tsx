// Cifras y avisos del "Inicio" del funcionario. Todo sale del servidor: no hay valores escritos a mano.
import { ArrowRight, CheckCircle2, ChevronRight, House, TriangleAlert, UsersRound } from 'lucide-react'
import { fmt, useDatos } from '../../funcionario/datos'
import type { Datos } from '../../funcionario/datos'

function indicadores(d: Datos | null) {
  const c = d?.porNivel.critico
  return [
    { text: 'Inmuebles en riesgo crítico', value: c && fmt(c.inmuebles), color: 'red', Icono: House, href: '#mapa-detalle' },
    { text: 'Personas en riesgo alto', value: d && fmt(d.porNivel.alto.personas), color: 'orange', Icono: UsersRound, href: '#indicadores-metas' },
    { text: 'Construcciones sin visita técnica', value: d && fmt(d.alertasPorTipo.construccion_sin_visita ?? 0), color: 'blue', Icono: TriangleAlert, href: '#modelo-calidad' },
    { text: 'Inmuebles críticos que bajan de nivel con el plan', value: d && `${fmt(d.simulacion.criticos_que_bajan)} de ${fmt(d.simulacion.criticos_antes)}`, color: 'green', Icono: CheckCircle2, href: '#plan-zona' },
  ]
}

export function Indicadores() {
  const { datos } = useDatos()
  return <div className="indicator-list" id="indicadores">{indicadores(datos).map(({ text, value, color, Icono, href }) =>
    <a key={text} href={href} className="indicator-card"><span className={`indicator-icon ${color}`}><Icono aria-hidden="true" size={20} /></span><span className="indicator-copy"><strong className={color}>{value ?? '—'}</strong><small>{text}</small></span><ChevronRight aria-hidden="true" size={16} /></a>)}</div>
}

export function Alertas() {
  const { datos: d, error } = useDatos()
  const c = d?.porNivel.critico
  const avisos = d && c ? [
    { texto: `${fmt(c.inmuebles)} inmuebles en riesgo crítico, con ${fmt(c.personas)} personas`, prioridad: 'Riesgo crítico', color: 'red' },
    { texto: `${fmt(d.alertasPorTipo.dato_faltante ?? 0)} alertas por datos faltantes`, prioridad: 'Requiere visita', color: 'orange' },
    { texto: `${fmt(d.alertasPorTipo.construccion_sin_visita ?? 0)} construcciones sin visita técnica`, prioridad: 'Pendiente de visita', color: 'blue' },
  ] : []
  return <article className="panel" id="alertas-panel"><header className="panel-heading"><h2><TriangleAlert aria-hidden="true" size={17} />Alertas Recientes</h2><a href="#modelo-calidad">Ver todas <ArrowRight aria-hidden="true" size={13} /></a></header>
    {avisos.length ? <ul className="activity-list">{avisos.map(a => <li key={a.texto}><i className={`priority-dot ${a.color}`} /><div className="activity-copy"><p>{a.texto}</p><span className={`status-pill ${a.color}`}>{a.prioridad}</span></div></li>)}</ul>
      : <p role="status">{error ?? 'Cargando datos del servidor…'}</p>}
  </article>
}
