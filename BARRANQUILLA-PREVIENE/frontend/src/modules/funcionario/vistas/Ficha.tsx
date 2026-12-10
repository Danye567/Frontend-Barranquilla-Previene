import { useEffect } from 'react'
import { QUEHACER, TIPO } from '../datos'
import type { Datos, Inmueble, Medida } from '../datos'
import { Badge } from './comunes'

// Ficha imprimible para la familia (bonus).
export default function Ficha({ d, i, onCerrar }: { d: Datos; i: Inmueble; onCerrar: () => void }) {
  const z = d.zonaPlan[i.z]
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
    <h3>¿Por qué?</h3><p>{i.x}</p>
    {i.m && <><h3>¿Qué haremos?</h3><p>{msg[i.m]}</p></>}
    <h3>¿Qué puede hacer usted?</h3><ul>{QUEHACER[i.t].map(t => <li key={t}>{t}</li>)}</ul>
    <p className="fn-emerg"><b>Emergencias: línea 123.</b> Defina con su familia un punto de encuentro y lleve a los niños, adultos mayores y personas con discapacidad primero.</p>
    <p className="pub-muted">Datos sintéticos de demostración. Este documento no contiene nombres, documentos ni teléfonos.</p>
  </div></div>
}
