import { useEffect } from 'react'
import { fmtPuntaje, QUEHACER, TIPO } from '../datos'
import type { Datos, Inmueble, Medida } from '../datos'
import { NIV } from '../../publico/niveles'
import { Badge } from './comunes'

// Ficha imprimible para la familia (bonus).
export default function Ficha({ d, i, onCerrar }: { d: Datos; i: Inmueble; onCerrar: () => void }) {
  const z = d.zonaPlan[i.z]
  const msg: Record<Medida, string> = {
    reubicar: 'La medida de la zona contempla reubicación asistida solo para inmuebles críticos con amenaza alta y estado estructural malo cuando mitigar no los saca del nivel crítico. La selección requiere evaluación técnica; esta ficha no confirma que su vivienda haya sido seleccionada ni que será contactada.',
    mitigar: 'La medida de la zona contempla obras para inmuebles críticos que puedan dejar de serlo con la intervención. Se requiere evaluación técnica; esta ficha no confirma que su vivienda haya sido seleccionada.',
    vigilar: 'La zona se mantiene bajo seguimiento porque las medidas evaluadas no reducen el riesgo crítico. Esto no implica una intervención individual en esta vivienda.',
    comunicar: 'La medida de la zona es comunicación preventiva para hogares que aceptaron notificaciones. Esta ficha es informativa y no confirma que se haya enviado un mensaje.',
  }
  const noPrioritario = i.n !== 'critico' && (i.m === 'mitigar' || i.m === 'reubicar')
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onCerrar() }; window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k) }, [onCerrar])
  return <div className="fn-ficha-fondo" role="dialog" aria-modal="true" aria-label="Ficha de prevención del hogar"><div className="fn-ficha">
    <div className="fn-noprint fn-ficha-acc"><button type="button" className="fn-btn" onClick={() => window.print()}>Imprimir</button> <button type="button" className="fn-btn sec" onClick={onCerrar}>Cerrar</button></div>
    <h1>Ficha de prevención del hogar</h1><p className="pub-muted">Alcaldía de Barranquilla · Oficina de Gestión del Riesgo</p><hr />
    <p><b>Inmueble:</b> {i.id} · {i.dir} · {i.b}<br /><b>Zona:</b> {i.z} {z?.nombre_zona}<br /><b>Amenaza:</b> {TIPO[i.t]}</p>
    <p style={{ fontSize: 20 }}>Nivel de riesgo: <Badge n={i.n} /> <b>{fmtPuntaje(i.p)}/100</b></p>
    <h3>¿Por qué?</h3><p>{i.x}</p>
    {i.m && <><h3>Medida definida para la zona</h3><p>{msg[i.m]}{noPrioritario && ` Su vivienda está en nivel ${NIV[i.n][0]} y no está priorizada para obras o reubicación, porque el plan solo atiende inmuebles críticos.`}</p></>}
    <h3>¿Qué puede hacer usted?</h3><ul>{QUEHACER[i.t].map(t => <li key={t}>{t}</li>)}</ul>
    <p className="fn-emerg"><b>Emergencias: línea 123.</b> Defina con su familia un punto de encuentro y lleve a los niños, adultos mayores y personas con discapacidad primero.</p>
    <p className="pub-muted">Datos sintéticos de demostración. Este documento no contiene nombres, documentos ni teléfonos.</p>
  </div></div>
}
