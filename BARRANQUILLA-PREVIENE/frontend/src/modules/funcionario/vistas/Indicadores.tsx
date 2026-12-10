import { useMemo, useState } from 'react'
import { NIV, NIVS } from '../../publico/niveles'
import type { Nivel } from '../../publico/niveles'
import { MED, TIPO, fmt } from '../datos'
import type { Amenaza, Datos, GrupoNivel, Medida, ZonaPlan } from '../datos'
import { Badge, Barra } from './comunes'
import './indicadores.css'

// Ventana "Indicadores y metas" (R7 de PLAN.md): cuánto riesgo hay hoy, a quién afecta
// y cuánto baja con el plan. Los filtros suman los inmuebles y las zonas que envía el servidor;
// sin filtros, las sumas son iguales a /api/indicadores y /api/plan/simulacion (verificado).

type Pestana = 'hoy' | 'plan' | 'vulnerable' | 'metas'
const PESTANAS: { id: Pestana; titulo: string; pregunta: string }[] = [
  { id: 'hoy', titulo: '1. Hoy', pregunta: '¿Cuánto riesgo hay?' },
  { id: 'plan', titulo: '2. Con el plan', pregunta: '¿Cuánto baja?' },
  { id: 'vulnerable', titulo: '3. Población vulnerable', pregunta: '¿A quién afecta?' },
  { id: 'metas', titulo: '4. Metas por zona', pregunta: '¿Qué meta tiene cada zona?' },
]

const pct = (parte: number, total: number) => (total > 0 ? Math.round(parte / total * 100) : 0)
const vacio = (): GrupoNivel => ({ inmuebles: 0, personas: 0, menores_5: 0, adultos_mayores: 0, discapacidad: 0 })

// Gráfica de barras pareadas: antes y después del plan, una fila por zona en el orden del plan.
type Medicion = 'criticos' | 'personas'
const MEDICIONES: Record<Medicion, { etiqueta: string; antes: (z: ZonaPlan) => number; despues: (z: ZonaPlan) => number; unidad: string }> = {
  criticos: { etiqueta: 'Inmuebles críticos', antes: z => z.criticos_antes, despues: z => z.criticos_despues, unidad: 'inmuebles críticos' },
  personas: { etiqueta: 'Personas en crítico', antes: z => z.personas_antes, despues: z => z.personas_despues, unidad: 'personas en riesgo crítico' },
}

function GraficaPlan({ plan }: { plan: ZonaPlan[] }) {
  const [medicion, setMedicion] = useState<Medicion>('criticos')
  const [activa, setActiva] = useState<string | null>(null)
  const M = MEDICIONES[medicion]
  const max = Math.max(1, ...plan.map(M.antes))
  return <div className="pub-card ind-grafica">
    <div className="ind-grafica-cabecera">
      <h3>Antes y después del plan, por zona</h3>
      <div className="ind-selector" role="group" aria-label="Qué medir">
        {(Object.keys(MEDICIONES) as Medicion[]).map(k => <button key={k} type="button" aria-pressed={medicion === k}
          className={medicion === k ? 'activo' : undefined} onClick={() => setMedicion(k)}>{MEDICIONES[k].etiqueta}</button>)}
      </div>
    </div>
    <p className="ind-leyenda" aria-hidden="true">
      <span><i className="ind-muestra antes" />Hoy</span><span><i className="ind-muestra despues" />Con el plan</span>
      <span className="ind-ayuda">Pase el mouse sobre una zona para ver cuánto baja.</span>
    </p>
    <ul className="ind-filas" aria-label={`${M.etiqueta} por zona, hoy y con el plan`}>
      {plan.map(z => {
        const a = M.antes(z), d = M.despues(z), baja = a - d
        const texto = `${z.orden}. ${z.nombre_zona}: ${fmt(a)} hoy, ${fmt(d)} con el plan`
        return <li key={z.id_zona} className={activa === z.id_zona ? 'activa' : undefined} aria-label={texto}
          onMouseEnter={() => setActiva(z.id_zona)} onMouseLeave={() => setActiva(null)}
          onFocus={() => setActiva(z.id_zona)} onBlur={() => setActiva(null)} tabIndex={0}>
          <span className="ind-zona"><b>{z.orden}</b> {z.nombre_zona}</span>
          <span className="ind-barras" aria-hidden="true">
            <span className="ind-barra antes" style={{ width: `${a / max * 100}%` }} /><span className="ind-valor">{fmt(a)}</span>
            <span className="ind-barra despues" style={{ width: `${d / max * 100}%` }} /><span className="ind-valor">{fmt(d)}</span>
          </span>
          {activa === z.id_zona && <span className="ind-detalle" role="status">
            {MED[z.medida][0]}: {baja > 0 ? <>bajan <b>{fmt(baja)}</b> {M.unidad} ({pct(baja, a)} %)</> : <>no cambian los {M.unidad}</>}
          </span>}
        </li>
      })}
    </ul>
  </div>
}

// Barras por nivel, con número y porcentaje del total.
function Niveles({ porNivel, campo, titulo }: { porNivel: Record<Nivel, GrupoNivel>; campo: keyof GrupoNivel; titulo: string }) {
  const total = NIVS.reduce((s, n) => s + porNivel[n][campo], 0)
  const mx = Math.max(1, ...NIVS.map(n => porNivel[n][campo]))
  return <div className="ind-niveles">
    <h3>{titulo} <small>{fmt(total)} en total</small></h3>
    {NIVS.map(n => <div className="fn-row fn-row-n" key={n}>
      <span><Badge n={n} /></span>
      <Barra pct={porNivel[n][campo] / mx * 100} color={NIV[n][1]} />
      <span className="v">{fmt(porNivel[n][campo])} <small>({pct(porNivel[n][campo], total)} %)</small></span>
    </div>)}
  </div>
}

function Cifra({ valor, texto, tono }: { valor: string; texto: string; tono?: 'rojo' | 'verde' }) {
  return <div className={`ind-cifra${tono ? ` ${tono}` : ''}`}><b>{valor}</b><span>{texto}</span></div>
}

export default function VistaIndicadores({ d }: { d: Datos }) {
  const [pestana, setPestana] = useState<Pestana>('hoy')
  const [amenaza, setAmenaza] = useState<Amenaza | ''>('')
  const [localidad, setLocalidad] = useState('')

  const localidades = useMemo(() => [...new Set(d.inmuebles.map(i => i.loc))].sort((a, b) => a.localeCompare(b, 'es')), [d])
  const amenazas = useMemo(() => (Object.keys(TIPO) as Amenaza[]).filter(t => d.inmuebles.some(i => i.t === t)), [d])

  // Hoy: se cuentan los inmuebles que cumplen los filtros.
  const porNivel = useMemo(() => {
    const r: Record<Nivel, GrupoNivel> = { critico: vacio(), alto: vacio(), medio: vacio(), bajo: vacio() }
    for (const i of d.inmuebles) {
      if ((amenaza && i.t !== amenaza) || (localidad && i.loc !== localidad)) continue
      const g = r[i.n]
      g.inmuebles++; g.personas += i.per; g.menores_5 += i.men; g.adultos_mayores += i.may; g.discapacidad += i.dis
    }
    return r
  }, [d, amenaza, localidad])

  // Con el plan: se suman las zonas que cumplen los filtros.
  const zonas = d.plan.filter(z => (!amenaza || z.tipo_amenaza === amenaza) && (!localidad || z.localidad === localidad))
  const t = zonas.reduce((s, z) => ({
    ca: s.ca + z.criticos_antes, cd: s.cd + z.criticos_despues, pa: s.pa + z.personas_antes, pd: s.pd + z.personas_despues,
  }), { ca: 0, cd: 0, pa: 0, pd: 0 })
  const porMedida = (Object.keys(MED) as Medida[]).map(m => [m, zonas.filter(z => z.medida === m).length] as const).filter(([, n]) => n > 0)

  const C = porNivel.critico
  const filtros = [amenaza && TIPO[amenaza], localidad].filter(Boolean).join(' · ')
  const hayFiltro = Boolean(amenaza || localidad)

  return <div className="ind-page">
    <header className="ind-cabecera">
      <h2>Indicadores y metas</h2>
      <p>¿Cuánto riesgo hay hoy, a quién afecta y cuánto baja con el plan?</p>
    </header>

    <div className="ind-filtros" role="group" aria-label="Filtrar indicadores">
      <label>Amenaza
        <select value={amenaza} onChange={e => setAmenaza(e.target.value as Amenaza | '')}>
          <option value="">Todas</option>
          {amenazas.map(a => <option key={a} value={a}>{TIPO[a]}</option>)}
        </select>
      </label>
      <label>Localidad
        <select value={localidad} onChange={e => setLocalidad(e.target.value)}>
          <option value="">Toda la ciudad</option>
          {localidades.map(l => <option key={l} value={l}>{l}</option>)}
        </select>
      </label>
      <span className="ind-filtros-estado" aria-live="polite">{hayFiltro ? <>Viendo: <b>{filtros}</b></> : 'Viendo: toda la ciudad'}</span>
      {hayFiltro && <button type="button" className="ind-quitar" onClick={() => { setAmenaza(''); setLocalidad('') }}>Quitar filtros</button>}
    </div>

    <p className="ind-resultado">
      {C.inmuebles === 0
        ? <>Con estos filtros no hay inmuebles en riesgo crítico.</>
        : <>Hoy hay <strong>{fmt(C.inmuebles)}</strong> inmuebles en riesgo crítico, con <strong>{fmt(C.personas)}</strong> personas.
          Con el plan bajan a <strong>{fmt(t.cd)}</strong> inmuebles y <strong>{fmt(t.pd)}</strong> personas
          (<strong>{pct(t.pa - t.pd, t.pa)} %</strong> menos personas en riesgo crítico).</>}
    </p>

    <div className="ind-pestanas" role="tablist" aria-label="Secciones de indicadores">
      {PESTANAS.map(p => <button key={p.id} type="button" role="tab" id={`tab-${p.id}`} aria-selected={pestana === p.id}
        aria-controls={`panel-${p.id}`} className={pestana === p.id ? 'activa' : undefined} onClick={() => setPestana(p.id)}>
        <b>{p.titulo}</b><span>{p.pregunta}</span>
      </button>)}
    </div>

    <section className="ind-panel" role="tabpanel" id={`panel-${pestana}`} aria-labelledby={`tab-${pestana}`}>
      {pestana === 'hoy' && <>
        <div className="ind-cifras">
          <Cifra valor={fmt(C.inmuebles)} texto="inmuebles en riesgo crítico" tono="rojo" />
          <Cifra valor={fmt(C.personas)} texto="personas en riesgo crítico" tono="rojo" />
          <Cifra valor={fmt(porNivel.alto.inmuebles)} texto="inmuebles en riesgo alto" />
        </div>
        <div className="pub-two fn-two">
          <div className="pub-card"><Niveles porNivel={porNivel} campo="inmuebles" titulo="Inmuebles por nivel" /></div>
          <div className="pub-card"><Niveles porNivel={porNivel} campo="personas" titulo="Personas por nivel" /></div>
        </div>
        <p className="ind-siguiente">Siguiente: <button type="button" onClick={() => setPestana('plan')}>2. ¿Cuánto baja con el plan? →</button></p>
      </>}

      {pestana === 'plan' && <>
        {zonas.length === 0 ? <p className="pub-muted">Con estos filtros no hay zonas en el plan.</p> : <>
          <div className="ind-cifras">
            <Cifra valor={`${fmt(t.ca - t.cd)} de ${fmt(t.ca)}`} texto="inmuebles críticos que bajan de nivel" tono="verde" />
            <Cifra valor={`${fmt(t.pa)} → ${fmt(t.pd)}`} texto="personas en riesgo crítico, antes y después" tono="verde" />
            <Cifra valor={porMedida.map(([m, n]) => `${n} ${MED[m][0].toLowerCase()}`).join(' · ')} texto={`${zonas.length === 1 ? '1 zona' : `${zonas.length} zonas`} por medida`} />
          </div>
          <GraficaPlan plan={zonas} />
          <p className="pub-muted">La simulación cambia los datos que la medida mejoraría y recalcula con el mismo modelo. Vigilar y comunicar no cambian el puntaje.</p>
        </>}
        <p className="ind-siguiente">Siguiente: <button type="button" onClick={() => setPestana('vulnerable')}>3. ¿A quién afecta? →</button></p>
      </>}

      {pestana === 'vulnerable' && <>
        <div className="ind-cifras">
          <Cifra valor={fmt(C.menores_5)} texto="menores de 5 años en riesgo crítico" tono="rojo" />
          <Cifra valor={fmt(C.adultos_mayores)} texto="adultos mayores en riesgo crítico" tono="rojo" />
          <Cifra valor={fmt(C.discapacidad)} texto="personas con discapacidad en riesgo crítico" tono="rojo" />
        </div>
        <div className="pub-card"><h3>Población vulnerable por nivel de riesgo</h3><div className="pub-table-wrap"><table><thead><tr>
          <th>Nivel</th><th className="num">Menores de 5 años</th><th className="num">Adultos mayores</th><th className="num">Personas con discapacidad</th><th className="num">Personas en total</th>
        </tr></thead><tbody>
          {NIVS.map(n => <tr key={n} className={n === 'critico' ? 'ind-fila-critica' : undefined}><td><Badge n={n} /></td>
            <td className="num">{fmt(porNivel[n].menores_5)}</td><td className="num">{fmt(porNivel[n].adultos_mayores)}</td>
            <td className="num">{fmt(porNivel[n].discapacidad)}</td><td className="num">{fmt(porNivel[n].personas)}</td></tr>)}
        </tbody></table></div>
          <p className="pub-muted">El orden del plan desempata con estas personas: a igual número de personas en riesgo crítico, va primero la zona con más menores de 5 años, adultos mayores y personas con discapacidad.</p></div>
        <p className="ind-siguiente">Siguiente: <button type="button" onClick={() => setPestana('metas')}>4. ¿Qué meta tiene cada zona? →</button></p>
      </>}

      {pestana === 'metas' && <div className="pub-card"><h3>Metas por zona, en el orden del plan</h3>
        {zonas.length === 0 ? <p className="pub-muted">Con estos filtros no hay zonas en el plan.</p>
          : <div className="pub-table-wrap"><table><thead><tr>
            <th>#</th><th>Zona</th><th>Medida</th><th className="num">Críticos antes → después</th><th className="num">Personas en crítico antes → después</th><th className="num">Meta: personas que salen</th>
          </tr></thead><tbody>
            {zonas.map(z => <tr key={z.id_zona}><td>{z.orden}</td><td><b>{z.id_zona}</b> {z.nombre_zona}</td><td>{MED[z.medida][0]}</td>
              <td className="num">{fmt(z.criticos_antes)} → {fmt(z.criticos_despues)}</td>
              <td className="num">{fmt(z.personas_antes)} → {fmt(z.personas_despues)}</td>
              <td className="num"><b>{fmt(z.personas_antes - z.personas_despues)}</b> ({pct(z.personas_antes - z.personas_despues, z.personas_antes)} %)</td></tr>)}
          </tbody></table></div>}
      </div>}
    </section>
  </div>
}
