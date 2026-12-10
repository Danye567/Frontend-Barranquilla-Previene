import { useEffect, useMemo, useRef, useState } from 'react'
import { Bell } from 'lucide-react'
import { fmt, useDatos } from './datos'
import type { Datos } from './datos'
import './notificaciones.css'

type Aviso = { id: string; nivel: 'rojo' | 'naranja' | 'azul'; texto: string; detalle: string; href: string }
const CLAVE = 'bp_notif_leidas'
const leerLeidas = (): string[] => { try { const v = JSON.parse(localStorage.getItem(CLAVE) ?? '[]'); return Array.isArray(v) ? v : [] } catch { return [] } }

// Avisos que se derivan de los datos del servidor: riesgo crítico, datos faltantes y construcciones sin visita.
function construirAvisos(d: Datos | null): Aviso[] {
  if (!d) return []
  const c = d.porNivel.critico, out: Aviso[] = []
  out.push({ id: `critico-${c.inmuebles}`, nivel: 'rojo', texto: `${c.inmuebles} inmuebles en riesgo crítico`, detalle: `${fmt(c.personas)} personas, ${c.menores_5} menores de 5 años`, href: '#mapa-detalle' })
  const faltan = d.alertasPorTipo.dato_faltante ?? 0
  if (faltan) out.push({ id: `faltante-${faltan}`, nivel: 'naranja', texto: `${faltan} alertas por datos faltantes`, detalle: 'Requieren visita de verificación', href: '#modelo-calidad' })
  const sv = d.alertasPorTipo.construccion_sin_visita ?? 0
  if (sv) out.push({ id: `sinvisita-${sv}`, nivel: 'azul', texto: `${sv} construcciones sin visita técnica`, detalle: 'Pendientes de visita y control de ocupación', href: '#lista-priorizada' })
  return out
}

export default function Notificaciones() {
  const { datos } = useDatos()
  const avisos = useMemo(() => construirAvisos(datos), [datos])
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
