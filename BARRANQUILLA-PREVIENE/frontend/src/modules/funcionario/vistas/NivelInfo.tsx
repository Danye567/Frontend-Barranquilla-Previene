// Ventana con la información de un nivel de riesgo, a la derecha del mapa. Se abre al
// hacer clic en su botón. Las cifras vienen del servidor y son de toda la ciudad.
import type { CSSProperties } from 'react'
import { Accessibility, Baby, PersonStanding } from 'lucide-react'
import { NIV } from '../../publico/niveles'
import type { Nivel } from '../../publico/niveles'
import { fmt } from '../datos'
import type { Datos } from '../datos'
import './NivelInfo.css'

// Rangos de puntaje y reglas del modelo aprobado (PLAN.md, sección 9).
const INFO: Record<Nivel, { rango: string; atencion: string }> = {
  critico: { rango: 'Puntaje de 40 o más', atencion: 'Es el nivel que atiende el plan de prevención, con la medida definida para cada zona.' },
  alto: { rango: 'Puntaje de 25 a menos de 40', atencion: 'El plan de intervención no lo incluye: atiende primero los inmuebles críticos.' },
  medio: { rango: 'Puntaje de 15 a menos de 25', atencion: 'El plan de intervención no lo incluye: atiende primero los inmuebles críticos.' },
  bajo: { rango: 'Puntaje menor de 15', atencion: 'El plan de intervención no lo incluye: atiende primero los inmuebles críticos.' },
}

export default function NivelInfo({ d, nivel, onCerrar }: { d: Datos; nivel: Nivel; onCerrar: () => void }) {
  const c = d.porNivel[nivel], total = d.inmuebles.length
  const pct = total ? Math.round(c.inmuebles / total * 100) : 0
  const porZona = d.plan
    .map(z => ({ z, n: d.inmuebles.filter(i => i.z === z.id_zona && i.n === nivel).length }))
    .filter(x => x.n > 0).sort((a, b) => b.n - a.n).slice(0, 3)
  const mayor = porZona[0]?.n ?? 1
  const vulnerables = [['Menores de 5 años', c.menores_5, Baby], ['Adultos mayores', c.adultos_mayores, PersonStanding], ['Con discapacidad', c.discapacidad, Accessibility]] as const

  // El color del nivel se usa en las marcas del diagrama; los textos van en tinta oscura para que se lean.
  return <section className="pub-card fn-nivel" style={{ '--nivel': NIV[nivel][1] } as CSSProperties} aria-labelledby="fn-nivel-titulo" aria-live="polite">
    <header>
      <button type="button" className="fn-nivel-x" aria-label="Cerrar la información del nivel" onClick={onCerrar}>×</button>
      <h2 id="fn-nivel-titulo"><i />Riesgo {NIV[nivel][0].toLowerCase()}</h2>
      <p>{INFO[nivel].rango}, en una escala de 0 a 100</p>
    </header>

    <div className="fn-nivel-resumen">
      {/* Anillo: qué parte de todos los inmuebles está en este nivel. pathLength=100 hace que el trazo sea el porcentaje. */}
      <svg viewBox="0 0 120 120" role="img" aria-label={`${pct} % de los inmuebles están en este nivel`}>
        <circle className="pista" cx="60" cy="60" r="50" />
        <circle className="arco" cx="60" cy="60" r="50" pathLength={100} strokeDasharray={`${total ? c.inmuebles / total * 100 : 0} 100`} transform="rotate(-90 60 60)" />
        <text className="cifra" x="60" y="62">{pct} %</text>
        <text className="nota" x="60" y="80">de inmuebles</text>
      </svg>
      <dl>
        <div><dt>Inmuebles</dt><dd>{fmt(c.inmuebles)}<small> de {fmt(total)}</small></dd></div>
        <div><dt>Personas</dt><dd>{fmt(c.personas)}</dd></div>
      </dl>
    </div>

    <h3>Población vulnerable</h3>
    <ul className="fn-nivel-grupos">{vulnerables.map(([t, v, Icono]) => <li key={t}><Icono size={18} aria-hidden="true" /><b>{fmt(v)}</b><span>{t}</span></li>)}</ul>

    {porZona.length > 0 && <><h3>Zonas con más inmuebles en este nivel</h3>
      <ol className="fn-nivel-zonas">{porZona.map(({ z, n }) => <li key={z.id_zona}>
        <span><b>{z.id_zona}</b> {z.nombre_zona}</span><strong>{fmt(n)}</strong>
        <div aria-hidden="true"><i style={{ width: `${n / mayor * 100}%` }} /></div>
      </li>)}</ol></>}
    <p className="fn-nivel-nota">{INFO[nivel].atencion}</p>
  </section>
}
