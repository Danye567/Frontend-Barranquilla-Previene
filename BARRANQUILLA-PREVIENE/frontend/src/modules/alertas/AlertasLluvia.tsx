import { useMemo, useState } from 'react'
import { BellRing, CloudOff, CloudRain, Flame, Mountain, Phone, Search, ShieldCheck, Waves, type LucideIcon } from 'lucide-react'
import geojsonText from '../dashboard/pages/data/zonas_amenaza.geojson?raw'
import { ACCIONES, type AmenazaAccion } from './acciones'

const numero = new Intl.NumberFormat('es-CO')
import './AlertasLluvia.css'

// Ventana "Alertas": une las alertas por zona con qué hacer antes y cuando hay alerta.
// Recorrido en tres pasos: 1) busque su zona, 2) vea cuándo se activa su alerta, 3) qué hacer.
// Pendiente: los umbrales salen de zonas_amenaza.geojson; deben pasar a la API
// (GET /api/zonas ya los tiene; /api/publico/zonas todavía no).

type Amenaza = AmenazaAccion
type PropiedadesZona = {
  id_zona: string
  nombre_zona: string
  tipo_amenaza: Amenaza
  localidad: string
  barrios: string
  umbral_lluvia_mm_h?: number | null
  elemento: string
}
type Figura = { geometry: { type: string }; properties: PropiedadesZona }
type Zona = Omit<PropiedadesZona, 'elemento' | 'umbral_lluvia_mm_h'> & { umbral_lluvia_mm_h: number | null }

const CAPA = JSON.parse(geojsonText) as { features: Figura[] }
const porId = new Map<string, Zona>()
for (const figura of CAPA.features) {
  const p = figura.properties
  if (figura.geometry.type !== 'Polygon' || p.elemento !== 'zona') continue
  if (!porId.has(p.id_zona)) porId.set(p.id_zona, { ...p, umbral_lluvia_mm_h: p.umbral_lluvia_mm_h ?? null })
}
const ZONAS = [...porId.values()].sort((a, b) => a.id_zona.localeCompare(b.id_zona))

const AMENAZAS: Record<Amenaza, { nombre: string; icono: LucideIcon }> = {
  inundacion: { nombre: 'Inundación', icono: Waves },
  deslizamiento: { nombre: 'Deslizamiento', icono: Mountain },
  incendio_forestal: { nombre: 'Incendio de cobertura vegetal', icono: Flame },
}
const ORDEN: Amenaza[] = ['inundacion', 'deslizamiento', 'incendio_forestal']

// Qué señal se vigila en cada amenaza. Solo la lluvia tiene datos (umbral por zona);
// para incendio el sistema no tiene un indicador de alerta, y la pantalla lo dice así.
const SENAL: Record<Amenaza, 'lluvia' | null> = { inundacion: 'lluvia', deslizamiento: 'lluvia', incendio_forestal: null }
const etiquetaZona = (z: Zona) => SENAL[z.tipo_amenaza] !== 'lluvia' ? 'Sin indicador'
  : z.umbral_lluvia_mm_h === null ? 'Sin umbral' : `Lluvia · ${numero.format(z.umbral_lluvia_mm_h)} mm/h`
const sinTildes = (t: string) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

export default function AlertasLluvia() {
  const [busqueda, setBusqueda] = useState('')
  const [filtro, setFiltro] = useState<Amenaza | null>(null)
  const [elegida, setElegida] = useState<Zona | null>(null)
  // Amenaza de los consejos: la de la zona elegida; si no hay zona, la del filtro o la que elija la persona.
  const [amenazaGuia, setAmenazaGuia] = useState<Amenaza>('inundacion')
  const amenaza = elegida?.tipo_amenaza ?? amenazaGuia

  const visibles = useMemo(() => {
    const texto = sinTildes(busqueda.trim())
    return ZONAS.filter(z => (!filtro || z.tipo_amenaza === filtro)
      && (!texto || sinTildes(`${z.id_zona} ${z.nombre_zona} ${z.localidad} ${z.barrios}`).includes(texto)))
  }, [busqueda, filtro])

  const elegirFiltro = (a: Amenaza | null) => {
    setFiltro(a)
    if (a) setAmenazaGuia(a)
    if (elegida && a && elegida.tipo_amenaza !== a) setElegida(null)
  }
  const elegirZona = (z: Zona) => {
    const quitar = elegida?.id_zona === z.id_zona
    setElegida(quitar ? null : z)
    if (!quitar) setAmenazaGuia(z.tipo_amenaza)
  }

  const Icono = AMENAZAS[amenaza].icono
  const acciones = ACCIONES[amenaza]

  return <section className="al" aria-labelledby="alertas-titulo">
    <header className="al-hero">
      <div>
        <span className="al-eyebrow"><BellRing aria-hidden="true" size={16} /> Prevención · antes y durante una alerta</span>
        <h2 id="alertas-titulo">Alertas</h2>
        <p>Busque su zona, conozca qué se vigila en ella y sepa qué hacer antes de una alerta y cuando llegue.</p>
      </div>
      <a className="al-123" href="tel:123"><Phone aria-hidden="true" size={18} /><span><b>123</b>Línea de emergencias</span></a>
    </header>

    <div className="al-estado" role="status">
      <CloudOff aria-hidden="true" size={20} />
      <p><b>Sin mediciones en tiempo real.</b> El sistema no recibe lecturas de estaciones ni reportes en tiempo real, por eso no muestra alertas activas ni genera avisos simulados. Use esta información como referencia y siga siempre los avisos oficiales.</p>
    </div>

    <ol className="al-pasos">
      {/* Paso 1 */}
      <li className="al-paso">
        <span className="al-num" aria-hidden="true">1</span>
        <div className="al-caja">
          <h3>Busque su zona</h3>
          <div className="al-filtros">
            <label className="al-buscar">
              <span className="visually-hidden">Buscar zona, barrio o localidad</span>
              <Search aria-hidden="true" size={16} />
              <input type="search" value={busqueda} onChange={e => setBusqueda(e.target.value)} placeholder="Barrio, zona o localidad. Ej.: Rebolo" />
            </label>
            <div className="al-chips" role="group" aria-label="Filtrar por amenaza">
              <button type="button" aria-pressed={filtro === null} className={filtro === null ? 'activo' : undefined} onClick={() => elegirFiltro(null)}>Todas</button>
              {ORDEN.map(a => {
                const I = AMENAZAS[a].icono
                return <button key={a} type="button" aria-pressed={filtro === a} className={filtro === a ? 'activo' : undefined} onClick={() => elegirFiltro(a)}>
                  <I aria-hidden="true" size={14} />{AMENAZAS[a].nombre}
                </button>
              })}
            </div>
          </div>
          <p className="al-conteo" aria-live="polite">{visibles.length === 1 ? '1 zona' : `${numero.format(visibles.length)} zonas`}{elegida ? ' · toque la zona elegida otra vez para quitarla' : ' · toque una para ver su alerta'}</p>
          <ul className="al-zonas">
            {visibles.map(z => {
              const I = AMENAZAS[z.tipo_amenaza].icono
              const activa = elegida?.id_zona === z.id_zona
              return <li key={z.id_zona}>
                <button type="button" aria-pressed={activa} className={`al-zona t-${z.tipo_amenaza}${activa ? ' activa' : ''}`} onClick={() => elegirZona(z)}>
                  <span className="al-zona-icono"><I aria-hidden="true" size={16} /></span>
                  <span className="al-zona-texto"><b>{z.nombre_zona}</b><small>{z.localidad} · {z.barrios}</small></span>
                  <span className="al-zona-umbral">{etiquetaZona(z)}</span>
                </button>
              </li>
            })}
            {!visibles.length && <li className="al-vacio">No hay zonas que coincidan. Pruebe con otro barrio o quite el filtro.</li>}
          </ul>
        </div>
      </li>

      {/* Paso 2 */}
      <li className="al-paso">
        <span className="al-num" aria-hidden="true">2</span>
        <div className="al-caja" aria-live="polite">
          <h3>Su alerta</h3>
          {!elegida ? <p className="al-ayuda">Elija una zona en el paso 1 para ver su amenaza y qué se vigila en ella.</p> : <div className={`al-alerta t-${elegida.tipo_amenaza}`}>
            <div className="al-alerta-zona">
              <span className="al-alerta-icono"><Icono aria-hidden="true" size={22} /></span>
              <div><b>{elegida.nombre_zona}</b><small>{elegida.id_zona} · {AMENAZAS[elegida.tipo_amenaza].nombre} · {elegida.localidad}</small><small>Barrios: {elegida.barrios}</small></div>
            </div>
            {SENAL[elegida.tipo_amenaza] === 'lluvia' ? <div className="al-alerta-datos">
              <div>
                <span>Qué se vigila</span>
                <b><CloudRain aria-hidden="true" size={18} />Lluvia</b>
                <small>Las lluvias fuertes pueden causar {elegida.tipo_amenaza === 'inundacion' ? 'inundaciones' : 'deslizamientos'} en esta zona.</small>
              </div>
              <div>
                <span>Umbral de referencia</span>
                {elegida.umbral_lluvia_mm_h === null
                  ? <><b className="al-sin">Sin umbral</b><small>Esta zona no tiene un umbral configurado. Siga los avisos oficiales.</small></>
                  : <><b>{numero.format(elegida.umbral_lluvia_mm_h)} mm/h</b><small>Valor de referencia; requiere validación operativa.</small></>}
              </div>
              <div>
                <span>Lluvia ahora</span>
                <b className="al-sin">Sin lectura</b>
                <small>No hay estaciones conectadas.</small>
              </div>
            </div> : <div className="al-alerta-datos">
              <div className="al-ancho">
                <span>Qué se vigila</span>
                <b className="al-sin">Sin indicador de alerta en el sistema</b>
                <small>El sistema no tiene datos para anticipar esta amenaza. Siga los avisos oficiales y de Bomberos, y aplique los consejos del paso 3.</small>
              </div>
            </div>}
          </div>}
        </div>
      </li>

      {/* Paso 3 */}
      <li className="al-paso">
        <span className="al-num" aria-hidden="true">3</span>
        <div className="al-caja">
          <div className="al-que-hacer-cabecera">
            <h3>Qué hacer ante {AMENAZAS[amenaza].nombre.toLowerCase()}</h3>
            {!elegida && <div className="al-chips" role="group" aria-label="Ver consejos de otra amenaza">
              {ORDEN.map(a => <button key={a} type="button" aria-pressed={amenaza === a} className={amenaza === a ? 'activo' : undefined} onClick={() => setAmenazaGuia(a)}>{AMENAZAS[a].nombre}</button>)}
            </div>}
          </div>
          {elegida && <p className="al-ayuda">Consejos para la amenaza de {elegida.nombre_zona}.</p>}
          <div className="al-fases">
            <section className="al-fase antes" aria-labelledby="fase-antes">
              <h4 id="fase-antes"><ShieldCheck aria-hidden="true" size={18} />Antes de la alerta <span>Prepárese</span></h4>
              <ul>{acciones.antes.map(t => <li key={t}>{t}</li>)}</ul>
            </section>
            <section className="al-fase alerta" aria-labelledby="fase-alerta">
              <h4 id="fase-alerta"><BellRing aria-hidden="true" size={18} />Cuando hay alerta <span>Actúe</span></h4>
              <ul>{acciones.alerta.map(t => <li key={t}>{t}</li>)}</ul>
            </section>
          </div>
        </div>
      </li>
    </ol>

    <footer className="al-pie">
      <p>Los umbrales de lluvia son valores de referencia: no indican la lluvia actual ni confirman una alerta, y requieren validación operativa. Esta información no sustituye los avisos oficiales.</p>
      <a href="#barrios">Consultar el riesgo de mi barrio →</a>
    </footer>
  </section>
}
