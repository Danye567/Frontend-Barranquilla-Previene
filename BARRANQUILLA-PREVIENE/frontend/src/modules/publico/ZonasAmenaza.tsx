// "Zonas de amenaza" de la vista pública: resumen y lista con gráficos. Solo totales por zona (R8).
import { Flame, Mountain, Waves } from 'lucide-react'
import { NIV } from './niveles'
import type { Amenaza, Zona } from './datos'
import './ZonasAmenaza.css'

const TIPOS: Record<Amenaza, { nombre: string; icono: typeof Waves }> = {
  inundacion: { nombre: 'Inundación', icono: Waves },
  deslizamiento: { nombre: 'Deslizamiento', icono: Mountain },
  incendio_forestal: { nombre: 'Incendio de cobertura vegetal', icono: Flame },
}
const fmt = (n: number) => n.toLocaleString('es-CO')
const suma = (zonas: Zona[], valor: (z: Zona) => number) => zonas.reduce((a, z) => a + valor(z), 0)
const enRiesgo = (z: Zona) => z.total_criticos + z.total_altos

export default function ZonasAmenaza({ zonas, seleccion, onElegir }: { zonas: Zona[]; seleccion: string | null; onElegir: (id: string) => void }) {
  const total = suma(zonas, z => z.total_inmuebles), riesgo = suma(zonas, enRiesgo)
  const porTipo = (Object.keys(TIPOS) as Amenaza[]).map(t => ({ t, n: suma(zonas.filter(z => z.tipo_amenaza === t), enRiesgo) })).sort((a, b) => b.n - a.n)
  const mayor = Math.max(porTipo[0]?.n ?? 1, 1)

  return <section className="pub-card zn" aria-labelledby="zn-titulo">
    <h2 id="zn-titulo">Zonas de amenaza</h2>

    <div className="zn-resumen">
      <div className="zn-cifra"><b>{fmt(riesgo)}</b><span>de {fmt(total)} viviendas en riesgo alto o crítico, en {zonas.length} zonas</span></div>
      <ul className="zn-tipos" aria-label="Viviendas en riesgo alto o crítico por tipo de amenaza">{porTipo.map(({ t, n }) => {
        const Icono = TIPOS[t].icono
        return <li key={t}><Icono size={16} aria-hidden="true" /><span>{TIPOS[t].nombre}</span><strong>{fmt(n)}</strong>
          <div aria-hidden="true"><i style={{ width: `${n / mayor * 100}%` }} /></div></li>
      })}</ul>
    </div>

    <p className="zn-leyenda">Viviendas de cada zona:
      <span><i style={{ background: NIV.critico[1] }} />Crítico</span><span><i style={{ background: NIV.alto[1] }} />Alto</span><span><i />Medio o bajo</span></p>

    {!zonas.length && <p className="pub-muted" role="status">Ninguna zona coincide con los filtros.</p>}
    <ol className="zn-lista">{zonas.map(z => {
      const Icono = TIPOS[z.tipo_amenaza].icono
      const parte = (n: number) => `${z.total_inmuebles ? n / z.total_inmuebles * 100 : 0}%`
      const detalle = `${z.total_criticos} en riesgo crítico y ${z.total_altos} en alto, de ${z.total_inmuebles} viviendas`
      return <li key={z.id_zona}>
        <button type="button" aria-pressed={seleccion === z.id_zona} onClick={() => onElegir(z.id_zona)} title={detalle}>
          <span className="zn-orden" title="Prioridad en el plan">{z.orden ? `#${z.orden}` : '—'}</span>
          <span className="zn-nombre"><b>{z.id_zona}</b> {z.nombre_zona}<small><Icono size={12} aria-hidden="true" />{TIPOS[z.tipo_amenaza].nombre} · {z.barrios}</small></span>
          <strong>{z.pct_alto_o_critico.toLocaleString('es-CO')} %</strong>
          <span className="zn-barra" role="img" aria-label={detalle}>
            {z.total_criticos > 0 && <i style={{ width: parte(z.total_criticos), background: NIV.critico[1] }} />}
            {z.total_altos > 0 && <i style={{ width: parte(z.total_altos), background: NIV.alto[1] }} />}
          </span>
        </button>
      </li>
    })}</ol>
  </section>
}
