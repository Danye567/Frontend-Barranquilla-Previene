import { useMemo, useState } from 'react'
import { ArrowRight, ChevronLeft, ChevronRight, CloudOff, CloudRain, MapPin, Search, TriangleAlert } from 'lucide-react'
import geojsonText from '../dashboard/pages/data/zonas_amenaza.geojson?raw'
import './AlertasLluvia.css'

type Amenaza = 'inundacion' | 'deslizamiento' | 'incendio_forestal'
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
type Filtro = 'todas' | 'configuradas' | 'pendientes'

const CAPA = JSON.parse(geojsonText) as { features: Figura[] }
const porId = new Map<string, Zona>()
for (const figura of CAPA.features) {
  const p = figura.properties
  if (figura.geometry.type !== 'Polygon' || p.elemento !== 'zona') continue
  if (!porId.has(p.id_zona)) porId.set(p.id_zona, { ...p, umbral_lluvia_mm_h: p.umbral_lluvia_mm_h ?? null })
}

const ZONAS = [...porId.values()].sort((a, b) => a.id_zona.localeCompare(b.id_zona))
const TIPO: Record<Amenaza, string> = {
  inundacion: 'Inundación',
  deslizamiento: 'Deslizamiento',
  incendio_forestal: 'Incendio de cobertura vegetal',
}
const numero = new Intl.NumberFormat('es-CO')
const POR_PAGINA = 8

export default function AlertasLluvia() {
  const [busqueda, setBusqueda] = useState('')
  const [filtro, setFiltro] = useState<Filtro>('todas')
  const [pagina, setPagina] = useState(1)
  const conUmbral = ZONAS.filter(z => z.umbral_lluvia_mm_h !== null).length
  const sinUmbral = ZONAS.length - conUmbral
  const visibles = useMemo(() => {
    const texto = busqueda.trim().toLocaleLowerCase('es-CO')
    return ZONAS.filter(z => {
      const coincideTexto = !texto || `${z.id_zona} ${z.nombre_zona} ${z.localidad} ${z.barrios}`.toLocaleLowerCase('es-CO').includes(texto)
      const coincideFiltro = filtro === 'todas' || (filtro === 'configuradas' ? z.umbral_lluvia_mm_h !== null : z.umbral_lluvia_mm_h === null)
      return coincideTexto && coincideFiltro
    })
  }, [busqueda, filtro])
  const totalPaginas = Math.ceil(visibles.length / POR_PAGINA)
  const inicioPagina = (pagina - 1) * POR_PAGINA
  const zonasPagina = visibles.slice(inicioPagina, inicioPagina + POR_PAGINA)
  const primerResultado = visibles.length ? inicioPagina + 1 : 0
  const ultimoResultado = Math.min(inicioPagina + POR_PAGINA, visibles.length)

  return <section className="fn-lluvia" aria-labelledby="lluvia-titulo">
    <header className="fn-lluvia__hero pub-bienvenida">
      <div>
        <span className="fn-lluvia__eyebrow"><CloudRain aria-hidden="true" size={16} /> Gestión del riesgo · vigilancia pluviométrica</span>
        <h2 id="lluvia-titulo">Alertas de lluvia</h2>
        <p>Consulta los umbrales de referencia definidos para las zonas de amenaza de Barranquilla.</p>
      </div>
      <a className="fn-lluvia__hero-link" href="#que-hacer">Recomendaciones preventivas <ArrowRight aria-hidden="true" size={16} /></a>
    </header>

    <div className="fn-lluvia__aviso" role="status">
      <span className="fn-lluvia__aviso-icon"><CloudOff aria-hidden="true" size={22} /></span>
      <div>
        <span className="fn-lluvia__estado">Sin mediciones en tiempo real</span>
        <h3>No hay una fuente pluviométrica conectada</h3>
        <p>El sistema no recibe lecturas de estaciones. Por eso no puede confirmar si se superó un umbral ni mostrar alertas activas. No se generan avisos con datos simulados.</p>
      </div>
    </div>

    <div className="fn-lluvia__indicadores" aria-label="Resumen de información disponible">
      <article className="fn-lluvia__indicador">
        <span className="fn-lluvia__indicador-icon"><CloudOff aria-hidden="true" size={18} /></span>
        <div><b>Sin dato</b><span>Lluvia observada</span></div>
      </article>
      <article className="fn-lluvia__indicador">
        <span className="fn-lluvia__indicador-icon"><MapPin aria-hidden="true" size={18} /></span>
        <div><b>{numero.format(conUmbral)} de {numero.format(ZONAS.length)}</b><span>Zonas con umbral de referencia</span></div>
      </article>
      <article className="fn-lluvia__indicador fn-lluvia__indicador--pendiente">
        <span className="fn-lluvia__indicador-icon"><TriangleAlert aria-hidden="true" size={18} /></span>
        <div><b>{numero.format(sinUmbral)}</b><span>Zonas sin umbral configurado</span></div>
      </article>
    </div>

    <section className="pub-card fn-lluvia__tabla" aria-labelledby="lluvia-zonas-titulo">
      <div className="fn-lluvia__tabla-cabecera">
        <div>
          <h3 id="lluvia-zonas-titulo">Umbrales de referencia por zona</h3>
          <p className="pub-muted">Un umbral es un valor de referencia; no indica la lluvia actual ni confirma una alerta.</p>
        </div>
        <span className="fn-lluvia__conteo" aria-live="polite">{numero.format(visibles.length)} {visibles.length === 1 ? 'zona' : 'zonas'}</span>
      </div>

      <div className="fn-lluvia__filtros">
        <label className="pub-field fn-lluvia__buscar">
          Buscar zona, barrio o localidad
          <span className="fn-lluvia__input-icon">
            <Search aria-hidden="true" size={16} />
            <input type="search" value={busqueda} onChange={e => { setBusqueda(e.target.value); setPagina(1) }} placeholder="Ej. Rebolo o ZI-01" />
          </span>
        </label>
        <label className="pub-field">
          Mostrar
          <select value={filtro} onChange={e => { setFiltro(e.target.value as Filtro); setPagina(1) }}>
            <option value="todas">Todas las zonas</option>
            <option value="configuradas">Con umbral</option>
            <option value="pendientes">Sin umbral</option>
          </select>
        </label>
      </div>

      <div className="pub-table-wrap">
        <table className="fn-lluvia__tabla-datos">
          <thead><tr><th>Zona y barrios</th><th>Tipo de amenaza</th><th className="num">Umbral de referencia</th><th>Lectura actual</th></tr></thead>
          <tbody>
            {zonasPagina.map(z => <tr key={z.id_zona}>
              <td><b>{z.id_zona} · {z.nombre_zona}</b><span className="fn-lluvia__subdato">{z.localidad} · {z.barrios}</span></td>
              <td>{TIPO[z.tipo_amenaza]}</td>
              <td className="num">{z.umbral_lluvia_mm_h === null ? <span className="fn-lluvia__sin-umbral">Sin configurar</span> : <b>{numero.format(z.umbral_lluvia_mm_h)} mm/h</b>}</td>
              <td><span className="fn-lluvia__sin-lectura"><i aria-hidden="true" />Sin lectura</span></td>
            </tr>)}
            {!visibles.length && <tr><td colSpan={4} className="pub-muted">No hay zonas que coincidan con los filtros.</td></tr>}
          </tbody>
        </table>
      </div>
      {totalPaginas > 1 && <nav className="fn-lluvia__paginacion" aria-label="Paginación de zonas">
        <span>Mostrando {numero.format(primerResultado)}–{numero.format(ultimoResultado)} de {numero.format(visibles.length)} zonas</span>
        <div className="fn-lluvia__paginacion-controles">
          <button type="button" onClick={() => setPagina(p => p - 1)} disabled={pagina === 1}>
            <ChevronLeft aria-hidden="true" size={16} /> Anterior
          </button>
          <span aria-live="polite" aria-atomic="true">Página {pagina} de {totalPaginas}</span>
          <button type="button" onClick={() => setPagina(p => p + 1)} disabled={pagina === totalPaginas}>
            Siguiente <ChevronRight aria-hidden="true" size={16} />
          </button>
        </div>
      </nav>}
      <p className="fn-lluvia__fuente">Fuente: cartografía base del proyecto. Los umbrales requieren validación operativa y no sustituyen los avisos oficiales.</p>
    </section>

    <footer className="fn-lluvia__pie">
      <p>Ante una emergencia, llama a la línea <b>123</b>.</p>
      <a href="#mapa-detalle">Consultar mapa de riesgos <ArrowRight aria-hidden="true" size={15} /></a>
    </footer>
  </section>
}
