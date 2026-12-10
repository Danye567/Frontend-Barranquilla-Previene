import { useEffect, useMemo, useRef, useState } from 'react'
import { Bell } from 'lucide-react'
import { DATA, ZONA_PLAN, fmt } from './datos'
import './notificaciones.css'

type Aviso = { id: string; nivel: 'rojo' | 'naranja' | 'azul'; texto: string; detalle: string; href: string }
const CLAVE = 'bp_notif_leidas'
const leerLeidas = (): string[] => { try { const v = JSON.parse(localStorage.getItem(CLAVE) ?? '[]'); return Array.isArray(v) ? v : [] } catch { return [] } }

// Avisos que se derivan de los datos del panel (alertas de lluvia, riesgo crítico y visitas pendientes).
function construirAvisos(): Aviso[] {
  const out: Aviso[] = []
  for (const r of DATA.alertas.resumen.filter(x => x.horas_sobre_umbral > 0).sort((a, b) => b.max_mm_h - a.max_mm_h)) {
    out.push({ id: `lluvia-${r.id_zona}-${r.horas_sobre_umbral}`, nivel: 'naranja', texto: `Lluvia sobre el umbral en ${r.id_zona} · ${ZONA_PLAN[r.id_zona]?.nombre_zona ?? ''}`, detalle: `${r.horas_sobre_umbral} h por encima de ${r.umbral_mm_h} mm/h (máx. ${r.max_mm_h} mm/h)`, href: '#alertas-envio' })
  }
  const crit = DATA.kpi.por_nivel_inmuebles.critico
  out.unshift({ id: `critico-${crit}`, nivel: 'rojo', texto: `${crit} inmuebles en riesgo crítico`, detalle: `${fmt(DATA.kpi.criticos_personas)} personas, ${DATA.kpi.criticos_menores5} menores de 5 años`, href: '#mapa-detalle' })
  const sv = DATA.calidad.construcciones_2026_sin_visita as number
  out.push({ id: `sinvisita-${sv}`, nivel: 'azul', texto: `${sv} construcciones de 2026 sin visita técnica`, detalle: 'Pendientes de visita y control de ocupación', href: '#lista-priorizada' })
  return out
}

export default function Notificaciones() {
  const avisos = useMemo(() => construirAvisos(), [])
  const [abierto, setAbierto] = useState(false)
  const [leidas, setLeidas] = useState<string[]>(leerLeidas)
  const caja = useRef<HTMLDivElement>(null)
  const noLeidas = avisos.filter(a => !leidas.includes(a.id)).length

  useEffect(() => {
    if (!abierto) return
    const clic = (e: MouseEvent) => { if (caja.current && !caja.current.contains(e.target as Node)) setAbierto(false) }
    const tecla = (e: KeyboardEvent) => { if (e.key === 'Escape') setAbierto(false) }
    document.addEventListener('mousedown', clic); document.addEventListener('keydown', tecla)
    return () => { document.removeEventListener('mousedown', clic); document.removeEventListener('keydown', tecla) }
  }, [abierto])

  const guardar = (ids: string[]) => { setLeidas(ids); localStorage.setItem(CLAVE, JSON.stringify(ids)) }
  const marcarTodas = () => guardar(avisos.map(a => a.id))

  return <div className="notif" ref={caja}>
    <button type="button" className="notification-button" aria-label={noLeidas ? `Notificaciones: ${noLeidas} sin leer` : 'Notificaciones: no hay nuevas'} aria-expanded={abierto} aria-haspopup="true" onClick={() => setAbierto(v => !v)}>
      <Bell />{noLeidas > 0 && <span>{noLeidas}</span>}
    </button>
    {abierto && <div className="notif-panel" role="region" aria-label="Notificaciones">
      <div className="notif-cab"><strong>Notificaciones</strong><button type="button" onClick={marcarTodas} disabled={!noLeidas}>Marcar todas como leídas</button></div>
      <ul>{avisos.map(a => <li key={a.id} className={leidas.includes(a.id) ? 'leida' : ''}>
        <a href={a.href} onClick={() => { guardar([...new Set([...leidas, a.id])]); setAbierto(false) }}>
          <i className={`notif-punto ${a.nivel}`} aria-hidden="true" /><span><b>{a.texto}</b><small>{a.detalle}</small></span>
        </a></li>)}</ul>
    </div>}
  </div>
}
