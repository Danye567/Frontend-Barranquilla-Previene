import { useEffect, useRef } from 'react'
import { cargarMapLibre } from './maplibre'
import './mapa3d.css'

const CENTRO: [number, number] = [-74.7964, 10.9878] // [longitud, latitud]

export default function Mapa3D() {
  const contenedor = useRef<HTMLDivElement>(null)

  useEffect(() => {
    let cancelado = false
    let mapa: { remove: () => void } | null = null
    cargarMapLibre().then(maplibregl => {
      if (cancelado || !contenedor.current) return
      const m = new maplibregl.Map({
        container: contenedor.current,
        style: 'https://tiles.openfreemap.org/styles/liberty', // incluye edificios 3D
        center: CENTRO,
        zoom: 16,
        pitch: 60, // inclinación
        bearing: -20, // rotación
        cooperativeGestures: true, // en pantallas táctiles no bloquea el scroll de la página
      })
      m.addControl(new maplibregl.NavigationControl({ visualizePitch: true }))
      new maplibregl.Marker().setLngLat(CENTRO).addTo(m)
      mapa = m
    })
    return () => { cancelado = true; mapa?.remove() }
  }, [])

  return <section className="map3d-card" aria-label="Mapa 3D de Barranquilla">
    <h2>Mapa 3D de Barranquilla</h2>
    <div className="map3d-frame" ref={contenedor} />
  </section>
}
