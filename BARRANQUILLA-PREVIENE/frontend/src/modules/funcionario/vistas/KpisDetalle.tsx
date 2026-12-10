// Tarjetas de cifras de "Mapa y detalle". Al hacer clic se abre un modal centrado con la
// explicación de la cifra y su reparto por zona, calculado con los datos del servidor.
import { useEffect, useRef, useState } from 'react'
import { fmt } from '../datos'
import type { Datos, Inmueble } from '../datos'

type Clave = 'inmuebles' | 'personas' | 'menores' | 'mayores' | 'discapacidad' | 'plan'
type Tarjeta = { clave: Clave; valor: string; titulo: string; color: string; explicacion: string; contar?: (i: Inmueble) => number }

function tarjetas(d: Datos): Tarjeta[] {
  const c = d.porNivel.critico, s = d.simulacion
  return [
    { clave: 'inmuebles', valor: fmt(c.inmuebles), titulo: 'Inmuebles en riesgo crítico', color: 'c', contar: () => 1, explicacion: 'Inmuebles con puntaje de riesgo de 40 o más, de 0 a 100. Son los que atiende primero el plan de prevención.' },
    { clave: 'personas', valor: fmt(c.personas), titulo: 'Personas en riesgo crítico', color: 'c', contar: i => i.per, explicacion: 'Personas que viven en los inmuebles con riesgo crítico.' },
    { clave: 'menores', valor: fmt(c.menores_5), titulo: 'Menores de 5 años en crítico', color: '', contar: i => i.men, explicacion: 'Niñas y niños menores de 5 años en inmuebles críticos. Necesitan ayuda para evacuar.' },
    { clave: 'mayores', valor: fmt(c.adultos_mayores), titulo: 'Adultos mayores en crítico', color: '', contar: i => i.may, explicacion: 'Adultos mayores en inmuebles críticos. Necesitan ayuda para evacuar.' },
    { clave: 'discapacidad', valor: fmt(c.discapacidad), titulo: 'Personas con discapacidad en crítico', color: '', contar: i => i.dis, explicacion: 'Personas con discapacidad en inmuebles críticos. Necesitan ayuda para evacuar.' },
    { clave: 'plan', valor: `${fmt(s.criticos_que_bajan)} de ${fmt(s.criticos_antes)}`, titulo: 'Críticos que bajan de nivel con el plan', color: 'g', explicacion: 'Resultado de la simulación: cuántos inmuebles críticos dejarían de serlo con la medida de cada zona. Es una estimación, no una obra ya hecha.' },
  ]
}

function Reparto({ d, t }: { d: Datos; t: Tarjeta }) {
  const contar = t.contar
  const filas: [string, string, string][] = contar
    ? d.plan.map(z => ({ z, n: d.inmuebles.filter(i => i.z === z.id_zona && i.n === 'critico').reduce((a, i) => a + contar(i), 0) }))
      .filter(x => x.n > 0).sort((a, b) => b.n - a.n).map(x => [x.z.id_zona, x.z.nombre_zona, fmt(x.n)])
    : [...d.plan].sort((a, b) => a.orden - b.orden).map(z => [z.id_zona, z.nombre_zona, `${z.criticos_antes} → ${z.criticos_despues}`])
  return <div className="pub-table-wrap"><table>
    <thead><tr><th>Zona</th><th className="num">{contar ? 'Cantidad' : 'Críticos antes → después'}</th></tr></thead>
    <tbody>{filas.map(([id, nombre, n]) => <tr key={id}><td><b>{id}</b> {nombre}</td><td className="num">{n}</td></tr>)}</tbody>
  </table></div>
}

export default function KpisDetalle({ d }: { d: Datos }) {
  const [abierta, setAbierta] = useState<Clave | null>(null)
  const modal = useRef<HTMLDialogElement>(null)
  const lista = tarjetas(d)
  const t = lista.find(x => x.clave === abierta)

  useEffect(() => { if (abierta) modal.current?.showModal(); else modal.current?.close() }, [abierta])

  return <>
    <h2 className="fn-kpis-titulo">Resumen general de la gestión del riesgo</h2>
    {/* El título es un encabezado (h2) y su botón cubre toda la tarjeta, para que se pueda abrir desde cualquier punto. */}
    <div className="fn-kpis">{lista.map(x => <article key={x.clave} className={`fn-kpi fn-kpi-abre ${x.color}`}><h2><button type="button" aria-haspopup="dialog" onClick={() => setAbierta(x.clave)}>{x.titulo}</button></h2><b>{x.valor}</b></article>)}</div>
    {/* El clic sobre el fondo oscuro llega al propio dialog: así se cierra al hacer clic fuera. */}
    <dialog ref={modal} className="fn-modal" aria-labelledby="fn-modal-titulo" onClose={() => setAbierta(null)} onClick={e => { if (e.target === e.currentTarget) setAbierta(null) }}>
      {t && <div className="fn-modal-caja">
        <button type="button" className="fn-modal-x" aria-label="Cerrar" onClick={() => setAbierta(null)}>×</button>
        <div className={`fn-kpi ${t.color}`}><h2 id="fn-modal-titulo">{t.titulo}</h2><b>{t.valor}</b></div>
        <p>{t.explicacion}</p>
        <Reparto d={d} t={t} />
      </div>}
    </dialog>
  </>
}
