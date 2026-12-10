import { useEffect, useRef, useState } from 'react'
import type { Map as MapLibreMap, LngLatBoundsLike, MapMouseEvent, Marker } from 'maplibre-gl'
import { NIV, NIVS } from '../publico/niveles'
import { ChevronsLeftRight, ChevronsRightLeft } from 'lucide-react'
import { cargarMapLibre } from '../mapa3d/maplibre'
import BotonPantalla from '../mapa3d/BotonPantalla'
import type { Inmueble, ZonaGeo } from './datos'


type Bounds = [number, number, number, number]
function recorrer(c: unknown, fn: (x: number, y: number) => void): void {
  const a = c as unknown[]
  if (typeof a[0] === 'number') fn(a[0] as number, a[1] as number); else a.forEach(x => recorrer(x, fn))
}
function limites(FEATURES: ZonaGeo[], id?: string): LngLatBoundsLike {
  let b: Bounds = [1e9, 1e9, -1e9, -1e9]
  FEATURES.filter(f => !id || f.properties.id_zona === id).forEach(f => recorrer(f.geometry.coordinates, (x, y) => { b = [Math.min(b[0], x), Math.min(b[1], y), Math.max(b[2], x), Math.max(b[3], y)] }))
  return [[b[0], b[1]], [b[2], b[3]]]
}
function limitesPuntos(puntos: Inmueble[]): LngLatBoundsLike | null {
  if (!puntos.length) return null
  const longitudes = puntos.map(p => p.lng), latitudes = puntos.map(p => p.lat)
  const centroLng = (Math.min(...longitudes) + Math.max(...longitudes)) / 2
  const centroLat = (Math.min(...latitudes) + Math.max(...latitudes)) / 2
  const medioAncho = Math.max((Math.max(...longitudes) - Math.min(...longitudes)) / 2, 0.0007)
  const medioAlto = Math.max((Math.max(...latitudes) - Math.min(...latitudes)) / 2, 0.0007)
  return [[centroLng - medioAncho, centroLat - medioAlto], [centroLng + medioAncho, centroLat + medioAlto]]
}
const puntosGeo = (l: Inmueble[]) => ({
  type: 'FeatureCollection',
  features: l.map(i => ({ type: 'Feature', properties: { id: i.id, p: i.p, color: NIV[i.n][1] }, geometry: { type: 'Point', coordinates: [i.lng, i.lat] } })),
}) as never

const VISTA_3D = { pitch: 45, bearing: -15 }
const AJUSTE = { padding: 60, maxZoom: 16, duration: 600, ...VISTA_3D }

type Props = { zonas: ZonaGeo[]; puntos: Inmueble[]; zona: string; focoPuntos: string; seleccionado: string | null; foco: string[]; reinicio: number; onPunto: (id: string) => void; onZona: (id: string) => void; ancho: boolean; onAncho: () => void }

export default function MapaInmuebles({ zonas, puntos, zona, focoPuntos, seleccionado, foco, reinicio, onPunto, onZona, ancho, onAncho }: Props) {
  const contenedor = useRef<HTMLDivElement>(null)
  const mapa = useRef<MapLibreMap | null>(null)
  const listo = useRef(false)
  const libreria = useRef<Awaited<ReturnType<typeof cargarMapLibre>> | null>(null)
  const etiqueta = useRef<Marker | null>(null)
  const [satelite, setSatelite] = useState(false)
  const estado = useRef({ puntos, zona, focoPuntos, seleccionado, foco, satelite, onPunto, onZona })
  useEffect(() => { estado.current = { puntos, zona, focoPuntos, seleccionado, foco, satelite, onPunto, onZona } })

  // Acerca el mapa a los inmuebles elegidos en el buscador (uno, o todos los de un barrio).
  const enfocar = () => {
    etiqueta.current?.remove()
    etiqueta.current = null
    const elegidos = estado.current.puntos.filter(i => estado.current.foco.includes(i.id))
    if (!mapa.current || !elegidos.length) return
    const lng = elegidos.map(i => i.lng), lat = elegidos.map(i => i.lat)
    mapa.current.fitBounds([[Math.min(...lng), Math.min(...lat)], [Math.max(...lng), Math.max(...lat)]], { ...AJUSTE, maxZoom: 17 })
    // Etiqueta flotante con el barrio, en el centro de lo que se enfocó.
    if (!libreria.current) return
    const globo = document.createElement('div')
    globo.className = 'pub-flotante'
    globo.textContent = [...new Set(elegidos.map(i => i.b))].join(', ')
    const centro: [number, number] = [(Math.min(...lng) + Math.max(...lng)) / 2, (Math.min(...lat) + Math.max(...lat)) / 2]
    etiqueta.current = new libreria.current.Marker({ element: globo, anchor: 'bottom', offset: [0, -28] }).setLngLat(centro).addTo(mapa.current)
  }

  useEffect(() => {
    let cancelado = false
    cargarMapLibre().then(maplibregl => {
      if (cancelado || !contenedor.current) return
      libreria.current = maplibregl
      const m = new maplibregl.Map({ container: contenedor.current, style: 'https://tiles.openfreemap.org/styles/liberty', bounds: limites(zonas), fitBoundsOptions: { padding: 50, maxZoom: 16 }, ...VISTA_3D, cooperativeGestures: true })
      m.addControl(new maplibregl.NavigationControl({ visualizePitch: true }))
      m.on('load', () => {
        const e = estado.current
        m.addSource('satelite', { type: 'raster', tileSize: 256, maxzoom: 19, tiles: ['https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'], attribution: 'Imágenes © Esri, Maxar, Earthstar Geographics y comunidad GIS' })
        const primera = m.getStyle().layers.find(l => l.type === 'symbol')?.id
        m.addLayer({ id: 'satelite', type: 'raster', source: 'satelite', layout: { visibility: e.satelite ? 'visible' : 'none' } }, primera)
        m.addSource('zonas', { type: 'geojson', data: { type: 'FeatureCollection', features: zonas } as never })
        const zonaF = ['==', ['get', 'elemento'], 'zona']
        const alta = ['==', ['get', 'nivel_amenaza'], 'alta']
        m.addLayer({ id: 'zonas-fill', type: 'fill', source: 'zonas', filter: zonaF as never, paint: { 'fill-color': ['case', alta, '#b3261e', '#e0b400'] as never, 'fill-opacity': ['case', alta, 0.22, 0.14] as never } })
        m.addLayer({ id: 'zonas-borde-alta', type: 'line', source: 'zonas', filter: ['all', zonaF, alta] as never, paint: { 'line-color': '#b3261e', 'line-width': 2 } })
        m.addLayer({ id: 'zonas-borde-media', type: 'line', source: 'zonas', filter: ['all', zonaF, ['!', alta]] as never, paint: { 'line-color': '#a98a00', 'line-width': 2, 'line-dasharray': [3, 2] } })
        m.addLayer({ id: 'cauces', type: 'line', source: 'zonas', filter: ['==', ['get', 'elemento'], 'cauce'], layout: { 'line-cap': 'round' }, paint: { 'line-color': '#2a7fc1', 'line-width': 3 } })
        m.addLayer({ id: 'zonas-sel', type: 'line', source: 'zonas', filter: ['==', ['get', 'id_zona'], e.zona], paint: { 'line-color': '#082B59', 'line-width': 4 } })
        m.addLayer({ id: 'zonas-etiqueta', type: 'symbol', source: 'zonas', filter: ['all', zonaF, alta] as never, layout: { 'text-field': ['get', 'id_zona'], 'text-font': ['Noto Sans Bold'], 'text-size': 12, 'text-allow-overlap': true }, paint: { 'text-color': '#22303d', 'text-halo-color': '#ffffff', 'text-halo-width': 2 } })
        m.addSource('inmuebles', { type: 'geojson', data: puntosGeo(e.puntos) })
        m.addLayer({ id: 'puntos', type: 'circle', source: 'inmuebles', paint: { 'circle-color': ['get', 'color'], 'circle-radius': ['interpolate', ['linear'], ['zoom'], 11, 3, 14, 5, 17, 9], 'circle-stroke-color': '#fff', 'circle-stroke-width': 1, 'circle-opacity': 0.92 }, layout: { 'circle-sort-key': ['get', 'p'] } })
        m.addLayer({ id: 'punto-sel', type: 'circle', source: 'inmuebles', filter: ['==', ['get', 'id'], e.seleccionado ?? ''], paint: { 'circle-color': 'rgba(0,0,0,0)', 'circle-radius': ['interpolate', ['linear'], ['zoom'], 11, 8, 17, 16], 'circle-stroke-color': '#111', 'circle-stroke-width': 3 } })
        m.on('click', (ev: MapMouseEvent) => {
          const p = m.queryRenderedFeatures(ev.point, { layers: ['puntos'] })[0]
          if (p) { estado.current.onPunto(String(p.properties.id)); return }
          const z = m.queryRenderedFeatures(ev.point, { layers: ['zonas-fill'] })[0]
          if (z) estado.current.onZona(String(z.properties.id_zona))
        })
        for (const capa of ['puntos', 'zonas-fill']) {
          m.on('mouseenter', capa, () => { m.getCanvas().style.cursor = 'pointer' })
          m.on('mouseleave', capa, () => { m.getCanvas().style.cursor = '' })
        }
        listo.current = true
        const bounds = e.focoPuntos ? limitesPuntos(e.puntos) : null
        if (bounds) m.fitBounds(bounds, AJUSTE)
        else if (e.zona) m.fitBounds(limites(zonas, e.zona), AJUSTE)
        mapa.current = m
        enfocar()
      })
      mapa.current = m
    })
    return () => { cancelado = true; listo.current = false; mapa.current?.remove(); mapa.current = null }
  }, [zonas])

  useEffect(() => { if (listo.current) (mapa.current?.getSource('inmuebles') as { setData: (d: never) => void } | undefined)?.setData(puntosGeo(puntos)) }, [puntos])
  useEffect(() => { if (listo.current) mapa.current?.setLayoutProperty('satelite', 'visibility', satelite ? 'visible' : 'none') }, [satelite])
  useEffect(() => {
    const m = mapa.current; if (!m || !listo.current) return
    m.setFilter('zonas-sel', ['==', ['get', 'id_zona'], zona])
    const bounds = focoPuntos ? limitesPuntos(puntos) : null
    m.fitBounds(bounds ?? limites(zonas, zona || undefined), AJUSTE)
  }, [zona, focoPuntos, puntos, zonas])
  useEffect(() => {
    const m = mapa.current; if (!m || !listo.current) return
    m.setFilter('punto-sel', ['==', ['get', 'id'], seleccionado ?? ''])
    const i = seleccionado ? estado.current.puntos.find(x => x.id === seleccionado) : null
    if (i) m.easeTo({ center: [i.lng, i.lat], zoom: Math.max(m.getZoom(), 15), duration: 500 })
  }, [seleccionado])

  useEffect(() => { if (listo.current) enfocar() }, [foco])
  // Al limpiar los filtros, el mapa vuelve a mostrar toda la ciudad.
  useEffect(() => { if (listo.current && reinicio) mapa.current?.fitBounds(limites(zonas), AJUSTE) }, [reinicio])

  return <div className="pub-map fn-map">
    <div className="pub-map-canvas" ref={contenedor} role="img" aria-label="Mapa de inmuebles por nivel de riesgo" />
    <div className="pub-map-top">
      <button type="button" className="pub-map-btn" onClick={() => { if (zona) onZona(''); else mapa.current?.fitBounds(limites(zonas), AJUSTE) }}>Ver toda la ciudad<span className="pub-map-corto">Ciudad</span></button>
      <button type="button" className="pub-map-btn" aria-pressed={satelite} onClick={() => setSatelite(v => !v)}>{satelite ? 'Mapa' : 'Satélite'}</button>
      <button type="button" className="pub-map-btn pub-map-ancho" aria-pressed={ancho} aria-label="Ampliar el mapa a lo ancho" title={ancho ? 'Volver al ancho normal' : 'Ampliar a lo ancho'} onClick={onAncho}>
        {ancho ? <ChevronsRightLeft size={16} aria-hidden="true" /> : <ChevronsLeftRight size={16} aria-hidden="true" />}
      </button>
      <BotonPantalla mapa={mapa} />
    </div>
    <div className="pub-legend">
      {NIVS.map(n => <span key={n}><i className="fn-dot" style={{ background: NIV[n][1] }} />{NIV[n][0]}</span>)}
      <span><s />Cauce</span>
      <span><em style={{ background: 'rgba(179,38,30,.22)' }} />Amenaza alta</span>
      <span><em style={{ background: 'rgba(224,180,0,.18)' }} />Amenaza media</span>
    </div>
  </div>
}
