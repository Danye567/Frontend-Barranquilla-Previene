import { useEffect, useRef, useState } from 'react'
import type { Map as MapLibreMap, LngLatBoundsLike, MapMouseEvent } from 'maplibre-gl'
import datos from './data/publico.json'
import { NIV, NIVS } from './niveles'
import type { Nivel } from './niveles'
import { cargarMapLibre } from '../mapa3d/maplibre'

type Feature = { type: 'Feature'; properties: Record<string, unknown> & { id_zona: string; nivel_amenaza: 'alta' | 'media' | null; elemento: 'zona' | 'cauce' }; geometry: { type: string; coordinates: unknown } }

const nivelZona: Record<string, Nivel> = Object.fromEntries((datos.zonas as { id_zona: string; nivel_zona: Nivel }[]).map(z => [z.id_zona, z.nivel_zona]))
const FEATURES: Feature[] = (datos.zonas_geo as unknown as { features: Feature[] }).features.map(f => ({
  ...f,
  properties: { ...f.properties, color: NIV[nivelZona[f.properties.id_zona]]?.[1] ?? '#787878' },
}))

type Bounds = [number, number, number, number]
const unir = (b: Bounds, x: number, y: number): Bounds => [Math.min(b[0], x), Math.min(b[1], y), Math.max(b[2], x), Math.max(b[3], y)]
function recorrer(c: unknown, fn: (x: number, y: number) => void): void {
  const a = c as unknown[]
  if (typeof a[0] === 'number') fn(a[0] as number, a[1] as number); else a.forEach(x => recorrer(x, fn))
}
function limites(id?: string): LngLatBoundsLike {
  let b: Bounds = [1e9, 1e9, -1e9, -1e9]
  FEATURES.filter(f => !id || f.properties.id_zona === id).forEach(f => recorrer(f.geometry.coordinates, (x, y) => { b = unir(b, x, y) }))
  return [[b[0], b[1]], [b[2], b[3]]]
}

// Vista 3D: inclinación y rotación (los edificios aparecen al acercarse).
const VISTA_3D = { pitch: 60, bearing: -20 }
const AJUSTE = { padding: 60, maxZoom: 16, duration: 600, ...VISTA_3D }

export default function MapaZonas({ selected, onSelect }: { selected: string | null; onSelect: (id: string) => void }) {
  const contenedor = useRef<HTMLDivElement>(null)
  const mapa = useRef<MapLibreMap | null>(null)
  const listo = useRef(false)
  const seleccion = useRef(selected)
  const alSeleccionar = useRef(onSelect)
  const [satelite, setSatelite] = useState(false)
  const sateliteRef = useRef(false)
  useEffect(() => { alSeleccionar.current = onSelect }, [onSelect])

  const aplicar = (id: string | null) => {
    const m = mapa.current; if (!m || !listo.current) return
    m.setFilter('zonas-sel', ['==', ['get', 'id_zona'], id ?? ''])
    m.fitBounds(limites(id ?? undefined), AJUSTE)
  }

  useEffect(() => {
    let cancelado = false
    cargarMapLibre().then(maplibregl => {
      if (cancelado || !contenedor.current) return
      const m = new maplibregl.Map({
        container: contenedor.current,
        style: 'https://tiles.openfreemap.org/styles/liberty',
        bounds: limites(),
        fitBoundsOptions: { padding: 50, maxZoom: 16 },
        ...VISTA_3D,
        cooperativeGestures: true, // en pantallas táctiles no bloquea el scroll de la página
      })
      m.addControl(new maplibregl.NavigationControl({ visualizePitch: true }))
      m.on('load', () => {
        // Imágenes satelitales (Esri World Imagery): debajo de las etiquetas del mapa y de las zonas.
        m.addSource('satelite', { type: 'raster', tileSize: 256, maxzoom: 19, tiles: ['https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'], attribution: 'Imágenes © Esri, Maxar, Earthstar Geographics y comunidad GIS' })
        const primeraEtiqueta = m.getStyle().layers.find(l => l.type === 'symbol')?.id
        m.addLayer({ id: 'satelite', type: 'raster', source: 'satelite', layout: { visibility: sateliteRef.current ? 'visible' : 'none' } }, primeraEtiqueta)
        m.addSource('zonas', { type: 'geojson', data: { type: 'FeatureCollection', features: FEATURES } as never })
        const zona = ['==', ['get', 'elemento'], 'zona']
        const alta = ['==', ['get', 'nivel_amenaza'], 'alta']
        m.addLayer({ id: 'zonas-fill', type: 'fill', source: 'zonas', filter: zona as never, paint: { 'fill-color': ['get', 'color'], 'fill-opacity': ['case', alta, 0.55, 0.3] as never } })
        m.addLayer({ id: 'zonas-borde-alta', type: 'line', source: 'zonas', filter: ['all', zona, alta] as never, paint: { 'line-color': '#b3261e', 'line-width': 2 } })
        m.addLayer({ id: 'zonas-borde-media', type: 'line', source: 'zonas', filter: ['all', zona, ['!', alta]] as never, paint: { 'line-color': '#a98a00', 'line-width': 2, 'line-dasharray': [3, 2] } })
        m.addLayer({ id: 'cauces', type: 'line', source: 'zonas', filter: ['==', ['get', 'elemento'], 'cauce'], layout: { 'line-cap': 'round' }, paint: { 'line-color': '#2a7fc1', 'line-width': 3 } })
        m.addLayer({ id: 'zonas-sel', type: 'line', source: 'zonas', filter: ['==', ['get', 'id_zona'], ''], paint: { 'line-color': '#082B59', 'line-width': 4 } })
        m.addLayer({ id: 'zonas-etiqueta', type: 'symbol', source: 'zonas', filter: ['all', zona, alta] as never, layout: { 'text-field': ['get', 'id_zona'], 'text-font': ['Noto Sans Bold'], 'text-size': 12, 'text-allow-overlap': true }, paint: { 'text-color': '#22303d', 'text-halo-color': '#ffffff', 'text-halo-width': 2 } })
        m.on('click', 'zonas-fill', (e: MapMouseEvent) => {
          const f = m.queryRenderedFeatures(e.point, { layers: ['zonas-fill'] })[0]
          if (f) alSeleccionar.current(String(f.properties.id_zona))
        })
        m.on('mouseenter', 'zonas-fill', () => { m.getCanvas().style.cursor = 'pointer' })
        m.on('mouseleave', 'zonas-fill', () => { m.getCanvas().style.cursor = '' })
        listo.current = true
        if (seleccion.current) aplicar(seleccion.current)
      })
      mapa.current = m
    })
    return () => { cancelado = true; listo.current = false; mapa.current?.remove(); mapa.current = null }
  }, [])

  useEffect(() => {
    sateliteRef.current = satelite
    if (listo.current) mapa.current?.setLayoutProperty('satelite', 'visibility', satelite ? 'visible' : 'none')
  }, [satelite])

  useEffect(() => { seleccion.current = selected; aplicar(selected) }, [selected])

  return <div className="pub-map">
    <div className="pub-map-canvas" ref={contenedor} role="img" aria-label="Mapa de zonas de amenaza de Barranquilla" />
    <div className="pub-map-top">
      <button type="button" className="pub-map-btn" onClick={() => { if (selected) onSelect(''); else mapa.current?.fitBounds(limites(), AJUSTE) }}>Ver toda la ciudad<span className="pub-map-corto">Ciudad</span></button>
      <button type="button" className="pub-map-btn" aria-pressed={satelite} onClick={() => setSatelite(v => !v)}>{satelite ? 'Mapa' : 'Satélite'}</button>
    </div>
    <div className="pub-legend">
      {NIVS.map(n => <span key={n}><em style={{ background: NIV[n][1], opacity: 0.6 }} />Zona: {NIV[n][0]}</span>)}
      <span><s />Cauce</span>
    </div>
  </div>
}
