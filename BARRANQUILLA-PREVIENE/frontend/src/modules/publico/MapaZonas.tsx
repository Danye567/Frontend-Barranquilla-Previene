import { useEffect, useRef, useState } from 'react'
import type { Map as MapLibreMap, LngLatBoundsLike, MapMouseEvent, Marker } from 'maplibre-gl'
import { ChevronsLeftRight, ChevronsRightLeft } from 'lucide-react'
import { cargarMapLibre } from '../mapa3d/maplibre'
import BotonPantalla from '../mapa3d/BotonPantalla'
import type { FeatureZona } from './datos'
import type { Capa } from './FiltrosZonas'

type Bounds = [number, number, number, number]
const unir = (b: Bounds, x: number, y: number): Bounds => [Math.min(b[0], x), Math.min(b[1], y), Math.max(b[2], x), Math.max(b[3], y)]
function recorrer(c: unknown, fn: (x: number, y: number) => void): void {
  const a = c as unknown[]
  if (typeof a[0] === 'number') fn(a[0] as number, a[1] as number); else a.forEach(x => recorrer(x, fn))
}
function limites(FEATURES: FeatureZona[], id?: string): LngLatBoundsLike {
  let b: Bounds = [1e9, 1e9, -1e9, -1e9]
  FEATURES.filter(f => !id || f.properties.id_zona === id).forEach(f => recorrer(f.geometry.coordinates, (x, y) => { b = unir(b, x, y) }))
  return [[b[0], b[1]], [b[2], b[3]]]
}

// Centro de cada zona (sobre su polígono de amenaza alta), para colocar la etiqueta.
function centros(features: FeatureZona[]): [string, [number, number]][] {
  const ids = [...new Set(features.filter(f => f.properties.elemento === 'zona').map(f => f.properties.id_zona))]
  return ids.map(id => {
    const [[x1, y1], [x2, y2]] = limites(features.filter(f => f.properties.elemento === 'zona'), id) as [[number, number], [number, number]]
    return [id, [(x1 + x2) / 2, (y1 + y2) / 2]]
  })
}

// El polígono de amenaza media cubre también al de alta. Se le abre un hueco con esa forma
// para que los dos volúmenes queden uno al lado del otro y no uno dentro del otro.
function sinSolapar(features: FeatureZona[]): FeatureZona[] {
  return features.map(f => {
    if (f.properties.nivel_amenaza !== 'media' || f.geometry.type !== 'Polygon') return f
    const huecos = features
      .filter(a => a.properties.id_zona === f.properties.id_zona && a.properties.nivel_amenaza === 'alta' && a.geometry.type === 'Polygon')
      .map(a => (a.geometry.coordinates as unknown[])[0])
    return { ...f, geometry: { type: 'Polygon', coordinates: [...(f.geometry.coordinates as unknown[]), ...huecos] } }
  })
}

// La zona elegida se pinta de azul: oscuro la amenaza alta y claro la media.
const color = (id: string | null) => ['case', ['all', ['==', ['get', 'id_zona'], id ?? ''], ['==', ['get', 'nivel_amenaza'], 'alta']], '#0a3d91', ['==', ['get', 'id_zona'], id ?? ''], '#6fb1f5', ['==', ['get', 'nivel_amenaza'], 'alta'], '#d3140f', '#f2b705']

// Vista 3D: inclinación y rotación (los edificios aparecen al acercarse).
const VISTA_3D = { pitch: 60, bearing: -20 }
const AJUSTE = { padding: 60, maxZoom: 16, duration: 600, ...VISTA_3D }

export default function MapaZonas({ features, selected, onSelect, ancho, onAncho, visibles, capa }: { capa: Capa | null; visibles: string[] | null; features: FeatureZona[]; selected: string | null; onSelect: (id: string) => void; ancho: boolean; onAncho: () => void }) {
  const contenedor = useRef<HTMLDivElement>(null)
  const mapa = useRef<MapLibreMap | null>(null)
  const listo = useRef(false)
  const seleccion = useRef(selected)
  const alSeleccionar = useRef(onSelect)
  const [satelite, setSatelite] = useState(false)
  const sateliteRef = useRef(false)
  const marcas = useRef(new Map<string, Marker>())
  const visiblesRef = useRef(visibles)

  // Deja en el mapa solo las zonas que pasan los filtros (null: todas) y se acerca a ellas.
  const capaRef = useRef(capa)
  const filtrarZonas = (ids: string[] | null, mover: boolean) => {
    const m = mapa.current; if (!m || !listo.current) return
    // Con una capa elegida en los filtros, el mapa dibuja solo esa.
    const elegida = capaRef.current
    const filtro = (elemento: 'zona' | 'cauce') => ['all', ['==', ['get', 'elemento'], elemento], ...(ids ? [['in', ['get', 'id_zona'], ['literal', ids]]] : []),
      ...(elemento === 'zona' && elegida && elegida !== 'cauce' ? [['==', ['get', 'nivel_amenaza'], elegida]] : [])]
    m.setFilter('zonas-fill', filtro('zona') as never)
    m.setFilter('cauces', filtro('cauce') as never)
    m.setLayoutProperty('zonas-fill', 'visibility', elegida === 'cauce' ? 'none' : 'visible')
    m.setLayoutProperty('cauces', 'visibility', elegida === 'alta' || elegida === 'media' ? 'none' : 'visible')
    marcas.current.forEach((marca, id) => { marca.getElement().style.display = !ids || ids.includes(id) ? '' : 'none' })
    const mostradas = ids ? features.filter(f => ids.includes(f.properties.id_zona)) : features
    if (mover && mostradas.length) m.fitBounds(limites(mostradas), AJUSTE)
  }
  useEffect(() => { alSeleccionar.current = onSelect }, [onSelect])

  const aplicar = (id: string | null) => {
    const m = mapa.current; if (!m || !listo.current) return
    m.setPaintProperty('zonas-fill', 'fill-extrusion-color', color(id) as never)
    m.fitBounds(limites(features, id ?? undefined), AJUSTE)
  }

  useEffect(() => {
    let cancelado = false
    cargarMapLibre().then(maplibregl => {
      if (cancelado || !contenedor.current) return
      const m = new maplibregl.Map({
        container: contenedor.current,
        style: 'https://tiles.openfreemap.org/styles/liberty',
        bounds: limites(features),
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
        m.addSource('zonas', { type: 'geojson', data: { type: 'FeatureCollection', features: sinSolapar(features) } as never })
        const zona = ['==', ['get', 'elemento'], 'zona']
        const alta = ['==', ['get', 'nivel_amenaza'], 'alta']
        m.addLayer({ id: 'cauces', type: 'line', source: 'zonas', filter: ['==', ['get', 'elemento'], 'cauce'], layout: { 'line-cap': 'round' }, paint: { 'line-color': '#2a7fc1', 'line-width': 3 } })
        // Volúmenes 3D: la amenaza alta es más alta que la media. De lejos se exagera la altura para que se note.
        m.addLayer({ id: 'zonas-fill', type: 'fill-extrusion', source: 'zonas', filter: zona as never, paint: { 'fill-extrusion-color': color(seleccion.current) as never, 'fill-extrusion-height': ['interpolate', ['linear'], ['zoom'], 11, ['case', alta, 380, 180], 14, ['case', alta, 90, 40], 16, ['case', alta, 36, 16]] as never, 'fill-extrusion-opacity': 0.8 } })
        for (const [id, centro] of centros(features)) {
          const etiqueta = document.createElement('button')
          etiqueta.type = 'button'
          etiqueta.className = 'pub-flotante'
          etiqueta.textContent = id
          etiqueta.setAttribute('aria-label', `Zona ${id}`)
          etiqueta.addEventListener('click', e => { e.stopPropagation(); alSeleccionar.current(id) })
          marcas.current.set(id, new maplibregl.Marker({ element: etiqueta, anchor: 'bottom', offset: [0, -28] }).setLngLat(centro).addTo(m))
        }
        m.on('click', 'zonas-fill', (e: MapMouseEvent) => {
          const f = m.queryRenderedFeatures(e.point, { layers: ['zonas-fill'] })[0]
          if (f) alSeleccionar.current(String(f.properties.id_zona))
        })
        m.on('mouseenter', 'zonas-fill', () => { m.getCanvas().style.cursor = 'pointer' })
        m.on('mouseleave', 'zonas-fill', () => { m.getCanvas().style.cursor = '' })
        listo.current = true
        filtrarZonas(visiblesRef.current, true)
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
  // Va después del de la selección: al filtrar, el mapa encuadra las zonas que quedan.
  const clave = visibles?.join() ?? null
  useEffect(() => {
    const antes = visiblesRef.current
    visiblesRef.current = visibles
    filtrarZonas(visibles, antes?.join() !== visibles?.join())
  }, [clave])
  useEffect(() => { capaRef.current = capa; filtrarZonas(visiblesRef.current, false) }, [capa])

  return <div className="pub-map">
    <div className="pub-map-canvas" ref={contenedor} role="img" aria-label="Mapa de zonas de amenaza de Barranquilla" />
    <div className="pub-map-top">
      <button type="button" className="pub-map-btn" onClick={() => { if (selected) onSelect(''); else mapa.current?.fitBounds(limites(features), AJUSTE) }}>Ver toda la ciudad<span className="pub-map-corto">Ciudad</span></button>
      <button type="button" className="pub-map-btn" aria-pressed={satelite} onClick={() => setSatelite(v => !v)}>{satelite ? 'Mapa' : 'Satélite'}</button>
      <button type="button" className="pub-map-btn pub-map-ancho" aria-pressed={ancho} aria-label="Ampliar el mapa a lo ancho" title={ancho ? 'Volver al ancho normal' : 'Ampliar a lo ancho'} onClick={onAncho}>
        {ancho ? <ChevronsRightLeft size={16} aria-hidden="true" /> : <ChevronsLeftRight size={16} aria-hidden="true" />}
      </button>
      <BotonPantalla mapa={mapa} />
    </div>
    <div className="pub-legend">
      <span><em style={{ background: 'rgba(179,38,30,.55)' }} />Amenaza alta</span>
      <span><em style={{ background: 'rgba(224,180,0,.3)' }} />Amenaza media</span>
      <span><s />Cauce</span>
    </div>
  </div>
}
