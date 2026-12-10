import { useMemo, useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { fmt, fmtPuntaje, MED, TIPO } from '../datos'
import { Badge } from './comunes'
import { irA } from './contexto'
import type { Ctx } from './contexto'
import FiltrosUI from './Filtros'

// Primera frase de la explicación, para la columna "Principal causa" de la lista.
const causa = (x: string) => x.split('. ')[0].replace(/\.$/, '') || '—'
const POR_PAGINA = 10

export default function VistaLista({ d, f, setF, lista, setSel, ficha }: Ctx) {
  const [pagina, setPagina] = useState(1)
  const filas = useMemo(() => [...lista].sort((a, b) => a.pos - b.pos), [lista])
  const totalPaginas = Math.ceil(filas.length / POR_PAGINA)
  const paginaActual = Math.min(pagina, Math.max(1, totalPaginas))
  const inicioPagina = (paginaActual - 1) * POR_PAGINA
  const filasPagina = filas.slice(inicioPagina, inicioPagina + POR_PAGINA)
  const primerResultado = filas.length ? inicioPagina + 1 : 0
  const ultimoResultado = Math.min(inicioPagina + POR_PAGINA, filas.length)

  const abrir = (id: string) => { setSel(id); irA('#mapa-detalle') }
  return <>
    <FiltrosUI d={d} f={f} setF={x => { setPagina(1); setF(x) }} />
    <div className="pub-card"><p className="pub-muted">{fmt(filas.length)} inmuebles priorizados por puntaje (desempate: más personas).</p>
      <div className="pub-table-wrap fn-lista"><table><thead><tr><th className="num">#</th><th>Inmueble</th><th>Barrio · Zona</th><th>Amenaza</th><th className="num">Puntaje</th><th>Nivel</th><th>Medida de la zona</th><th className="num">Pers.</th><th className="num">Vuln.</th><th>Principal causa</th><th /></tr></thead><tbody>
        {filasPagina.map(i => <tr key={i.id} className="click" tabIndex={0} onClick={() => abrir(i.id)} onKeyDown={e => { if (e.key === 'Enter') abrir(i.id) }}>
          <td className="num">{i.pos}</td><td><b>{i.id}</b></td><td>{i.b} · {i.z}</td><td>{TIPO[i.t]}</td><td className="num"><b>{fmtPuntaje(i.p)}</b></td><td><Badge n={i.n} /></td><td>{i.m ? MED[i.m][0] : '—'}</td><td className="num">{i.per}</td><td className="num">{i.men + i.may + i.dis}</td><td>{causa(i.x)}</td>
          <td><button type="button" className="fn-btn sec fn-mini" onClick={e => { e.stopPropagation(); ficha(i.id) }}>Ficha</button></td></tr>)}
        {!filas.length && <tr><td colSpan={11} className="pub-muted">Ningún inmueble coincide con los filtros.</td></tr>}
      </tbody></table></div>
      <div className="fn-lista__pie">
        <span>Mostrando {fmt(primerResultado)}–{fmt(ultimoResultado)} de {fmt(filas.length)} inmuebles</span>
        {totalPaginas > 1 && <nav className="fn-lista__paginacion" aria-label="Paginación de inmuebles priorizados">
          <button type="button" className="fn-btn sec" onClick={() => setPagina(Math.max(1, paginaActual - 1))} disabled={paginaActual === 1}>
            <ChevronLeft aria-hidden="true" size={16} /> Anterior
          </button>
          <span aria-live="polite" aria-atomic="true">Página {paginaActual} de {totalPaginas}</span>
          <button type="button" className="fn-btn sec" onClick={() => setPagina(Math.min(totalPaginas, paginaActual + 1))} disabled={paginaActual === totalPaginas}>
            Siguiente <ChevronRight aria-hidden="true" size={16} />
          </button>
        </nav>}
        <a className="fn-btn sec" href="/api/resultados.csv">Descargar resultados (CSV)</a>
      </div>
    </div>
  </>
}
