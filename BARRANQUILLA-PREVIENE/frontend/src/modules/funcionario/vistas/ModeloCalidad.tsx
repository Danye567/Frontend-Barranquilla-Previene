import type { Datos } from '../datos'

// Ventana "Modelo y calidad".
const TIPOS_ALERTA: Record<string, string> = {
  dato_faltante: 'Dato faltante (material, estado o SISBÉN): requiere visita',
  construccion_sin_visita: 'Construcción reciente sin visita técnica',
  hogar_solo_menores: 'Hogar con solo menores de edad',
  evento_antes_construccion: 'Evento registrado antes de la construcción',
  visita_antes_construccion: 'Visita registrada antes de la construcción',
}

export default function VistaModelo({ d }: { d: Datos }) {
  const total = Object.values(d.alertasPorTipo).reduce((a, b) => a + b, 0)
  const incompletos = d.inmuebles.filter(i => i.est).length
  return <div className="pub-two fn-two2">
    <div className="pub-card"><h2>Calidad de datos: qué se detectó</h2><div className="pub-table-wrap"><table><tbody>
      {Object.entries(d.alertasPorTipo).sort((a, b) => b[1] - a[1]).map(([k, v]) => <tr key={k}><td>{TIPOS_ALERTA[k] ?? k}</td><td className="num">{v}</td></tr>)}
      <tr><td><b>Total de alertas</b></td><td className="num"><b>{total}</b></td></tr>
      <tr><td>Inmuebles con puntaje incompleto</td><td className="num">{incompletos}</td></tr>
    </tbody></table></div>
      <p className="pub-muted">Las inconsistencias se marcan, no se borran. Un dato que falta nunca cuenta como cero: su peso se reparte entre los datos que sí existen.</p></div>
    <div className="pub-card"><h2>Modelo de riesgo (explicable)</h2>
      <p><b>Riesgo = (Amenaza ÷ 100) × (0,5·Vulnerabilidad física + 0,5·Vulnerabilidad social) × Exposición</b>, de 0 a 100.</p>
      <p><b>Niveles:</b> crítico ≥ 40 · alto ≥ 25 · medio ≥ 15 · bajo &lt; 15</p>
      <h3>Amenaza</h3><div>Tipo y nivel del lugar, distancia al cauce o a la vegetación, y pendiente. El muro de contención multiplica la amenaza de deslizamiento por 0,7.</div>
      <h3>Vulnerabilidad física</h3><div>Estado 35 % · material 30 % · eventos previos 20 % · alcantarillado 10 % · ocupación 5 %</div>
      <h3>Vulnerabilidad social (hogar más frágil)</h3><div>Personas que necesitan ayuda (menores de 5 años, adultos mayores y personas con discapacidad) 50 % · SISBÉN 30 % · tenencia 20 %. Si el inmueble no tiene hogares, cuenta solo la vulnerabilidad física.</div>
      <h3>Exposición</h3><div>Residencial y mixto: 0,5 + 0,5 × (personas − 1) ÷ 9, máximo 1. Comercial: 0,4.</div>
      <p className="pub-muted">Los datos son sintéticos: los barrios existen, pero los inmuebles, hogares, zonas y eventos son inventados para la prueba.</p></div>
  </div>
}
