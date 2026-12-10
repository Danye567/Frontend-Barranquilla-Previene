import { useMemo, useState } from 'react'
import { fmt, fmtPuntaje, MED, TIPO } from '../datos'
import { Badge } from './comunes'
import { irA } from './contexto'
import type { Ctx } from './contexto'
import FiltrosUI from './Filtros'

// Primera frase de la explicación, para la columna "Principal causa" de la lista.
const causa = (x: string) => x.split('. ')[0].replace(/\.$/, '') || '—'

export default function VistaLista({ d, f, setF, lista, setSel, ficha }: Ctx) {
  const [n, setN] = useState(60)
  const filas = useMemo(() => [...lista].sort((a, b) => a.pos - b.pos), [lista])
  const abrir = (id: string) => { setSel(id); irA('#mapa-detalle') }
  return <>
    <FiltrosUI d={d} f={f} setF={x => { setN(60); setF(x) }} />
    <div className="pub-card"><p className="pub-muted">{fmt(filas.length)} inmuebles priorizados por puntaje (desempate: más personas). Mostrando {Math.min(n, filas.length)}.</p>
      <div className="pub-table-wrap fn-lista"><table><thead><tr><th className="num">#</th><th>Inmueble</th><th>Barrio · Zona</th><th>Amenaza</th><th className="num">Puntaje</th><th>Nivel</th><th>Medida de la zona</th><th className="num">Pers.</th><th className="num">Vuln.</th><th>Principal causa</th><th /></tr></thead><tbody>
        {filas.slice(0, n).map(i => <tr key={i.id} className="click" tabIndex={0} onClick={() => abrir(i.id)} onKeyDown={e => { if (e.key === 'Enter') abrir(i.id) }}>
          <td className="num">{i.pos}</td><td><b>{i.id}</b></td><td>{i.b} · {i.z}</td><td>{TIPO[i.t]}</td><td className="num"><b>{fmtPuntaje(i.p)}</b></td><td><Badge n={i.n} /></td><td>{i.m ? MED[i.m][0] : '—'}</td><td className="num">{i.per}</td><td className="num">{i.men + i.may + i.dis}</td><td>{causa(i.x)}</td>
          <td><button type="button" className="fn-btn sec fn-mini" onClick={e => { e.stopPropagation(); ficha(i.id) }}>Ficha</button></td></tr>)}
        {!filas.length && <tr><td colSpan={11} className="pub-muted">Ningún inmueble coincide con los filtros.</td></tr>}
      </tbody></table></div>
      <p>{filas.length > n && <button type="button" className="fn-btn sec" onClick={() => setN(n + 100)}>Mostrar más</button>} <a className="fn-btn sec" href="/api/resultados.csv">Descargar resultados (CSV)</a></p></div>
  </>
}
