import { NIV, NIVS } from '../../publico/niveles'
import { MED, fmt } from '../datos'
import type { Datos, GrupoNivel, Medida } from '../datos'
import { Badge, Barra, Kpi } from './comunes'

// Ventana "Indicadores y metas".
function Niveles({ d, campo, titulo }: { d: Datos; campo: keyof GrupoNivel; titulo: string }) {
  const mx = Math.max(1, ...NIVS.map(n => d.porNivel[n][campo]))
  return <><h3>{titulo}</h3>{NIVS.map(n => <div className="fn-row fn-row-n" key={n}><span><Badge n={n} /></span><Barra pct={d.porNivel[n][campo] / mx * 100} color={NIV[n][1]} /><span className="v">{fmt(d.porNivel[n][campo])}</span></div>)}</>
}

export default function VistaIndicadores({ d }: { d: Datos }) {
  const C = d.porNivel.critico, S = d.simulacion
  const medidas = (Object.keys(MED) as Medida[]).filter(m => S.por_medida[m])
  return <>
    <div className="fn-kpis">
      <Kpi v={`${fmt(S.criticos_que_bajan)} de ${fmt(S.criticos_antes)}`} l="inmuebles críticos que bajan de nivel con el plan" c="g" />
      <Kpi v={`${fmt(S.personas_antes)} → ${fmt(S.personas_despues)}`} l="personas en riesgo crítico, antes y después del plan" c="g" />
      <Kpi v={medidas.map(m => `${S.por_medida[m]} ${MED[m][0].toLowerCase()}`).join(' · ')} l="zonas por medida" />
    </div>
    <div className="pub-two fn-two">
      <div className="pub-card"><h2>Hoy</h2><Niveles d={d} campo="inmuebles" titulo="Inmuebles por nivel" /><Niveles d={d} campo="personas" titulo="Personas por nivel" /></div>
      <div className="pub-card"><h2>Población vulnerable en riesgo crítico</h2><div className="pub-table-wrap"><table><thead><tr><th>Grupo</th><th className="num">En crítico hoy</th></tr></thead><tbody>
        <tr><td>Menores de 5 años</td><td className="num">{C.menores_5}</td></tr>
        <tr><td>Adultos mayores</td><td className="num">{C.adultos_mayores}</td></tr>
        <tr><td>Personas con discapacidad</td><td className="num">{C.discapacidad}</td></tr></tbody></table></div>
        <p className="pub-muted">La simulación cambia los datos que la medida mejoraría y recalcula con el mismo modelo. Vigilar y comunicar no cambian el puntaje.</p></div>
    </div>
    <div className="pub-card"><h2>Metas por zona, en el orden del plan</h2><div className="pub-table-wrap"><table><thead><tr><th>#</th><th>Zona</th><th>Medida</th><th className="num">Críticos antes → después</th><th className="num">Personas en crítico antes → después</th></tr></thead><tbody>
      {d.plan.map(z => <tr key={z.id_zona}><td>{z.orden}</td><td><b>{z.id_zona}</b> {z.nombre_zona}</td><td>{MED[z.medida][0]}</td><td className="num">{z.criticos_antes} → {z.criticos_despues}</td><td className="num">{fmt(z.personas_antes)} → {fmt(z.personas_despues)}</td></tr>)}</tbody></table></div></div>
  </>
}
