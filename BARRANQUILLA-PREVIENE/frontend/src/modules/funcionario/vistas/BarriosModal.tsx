// Botón "Riesgo por barrio" y su ventana emergente. Muestra la misma tabla de la vista pública.
import { useEffect, useRef, useState } from 'react'
import { MapPin } from 'lucide-react'
import { VistaBarrios } from '../../publico/PublicoPanel'
import { usePublico } from '../../publico/datos'
import './BarriosModal.css'

// Los datos se piden solo al abrir la ventana.
function Contenido() {
  const { datos: d, error } = usePublico()
  if (error) return <p role="alert">No se pudieron cargar los datos. Intente de nuevo en unos minutos.</p>
  return d ? <VistaBarrios d={d} /> : <p role="status">Cargando datos…</p>
}

export default function BarriosModal() {
  const [abierta, setAbierta] = useState(false)
  const modal = useRef<HTMLDialogElement>(null)
  useEffect(() => { if (abierta) modal.current?.showModal(); else modal.current?.close() }, [abierta])

  return <>
    <button type="button" className="fn-barrios-boton" aria-haspopup="dialog" onClick={() => setAbierta(true)}><MapPin size={16} aria-hidden="true" />Riesgo por barrio</button>
    {/* El clic sobre el fondo oscuro llega al propio dialog: así se cierra al hacer clic fuera. */}
    <dialog ref={modal} className="fn-modal fn-barrios" aria-label="Riesgo por barrio" onClose={() => setAbierta(false)} onClick={e => { if (e.target === e.currentTarget) setAbierta(false) }}>
      {abierta && <div className="fn-modal-caja">
        <button type="button" className="fn-modal-x" aria-label="Cerrar" onClick={() => setAbierta(false)}>×</button>
        <Contenido />
      </div>}
    </dialog>
  </>
}
