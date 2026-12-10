// Botón para ver un mapa en pantalla completa y volver. Solo aparece en computadores.
import { useEffect, useRef, useState } from 'react'
import type { RefObject } from 'react'
import type { Map as MapLibreMap } from 'maplibre-gl'
import { Maximize2, Minimize2 } from 'lucide-react'
import './BotonPantalla.css'

export default function BotonPantalla({ mapa }: { mapa: RefObject<MapLibreMap | null> }) {
  const boton = useRef<HTMLButtonElement>(null)
  const [completa, setCompleta] = useState(false)

  // El cambio también llega al salir con la tecla Esc.
  useEffect(() => {
    const alCambiar = () => {
      const activa = document.fullscreenElement !== null && document.fullscreenElement === boton.current?.closest('.pub-map')
      setCompleta(activa)
      // En pantalla completa no hay página que desplazar: la rueda del ratón acerca el mapa directamente.
      if (activa) mapa.current?.cooperativeGestures.disable(); else mapa.current?.cooperativeGestures.enable()
    }
    document.addEventListener('fullscreenchange', alCambiar)
    return () => document.removeEventListener('fullscreenchange', alCambiar)
  }, [mapa])

  const alternar = () => { if (completa) void document.exitFullscreen(); else void boton.current?.closest('.pub-map')?.requestFullscreen() }
  const texto = completa ? 'Salir de pantalla completa' : 'Ver en pantalla completa'
  const Icono = completa ? Minimize2 : Maximize2

  return <button ref={boton} type="button" className="pub-map-btn pub-map-pantalla" aria-label={texto} title={texto} onClick={alternar}><Icono size={16} aria-hidden="true" /></button>
}
