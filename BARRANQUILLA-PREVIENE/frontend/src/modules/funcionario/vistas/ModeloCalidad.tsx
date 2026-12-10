import { useState } from 'react'
import type { FormEvent } from 'react'
import { isAxiosError } from 'axios'
import { api } from '../../../services/api'
import type { Datos } from '../datos'
import { olvidarDatos } from '../datos'
import './calidad.css'

// Ventana "Modelo y calidad": cargar datos (R1), revisar su calidad y explicar el modelo (R3).
// Usa los estilos de pestañas y cifras de indicadores.css (ind-pestanas, ind-cifra).

const TIPOS_ALERTA: Record<string, string> = {
  dato_faltante: 'Dato faltante (material, estado o SISBÉN): requiere visita',
  construccion_sin_visita: 'Construcción reciente sin visita técnica',
  hogar_solo_menores: 'Hogar con solo menores de edad',
  evento_antes_construccion: 'Evento registrado antes de la construcción',
  visita_antes_construccion: 'Visita registrada antes de la construcción',
}

type Pestana = 'cargar' | 'calidad' | 'modelo'
const PESTANAS: { id: Pestana; titulo: string; pregunta: string }[] = [
  { id: 'cargar', titulo: '1. Cargar datos', pregunta: 'Subir y revisar un archivo' },
  { id: 'calidad', titulo: '2. Calidad de datos', pregunta: '¿Qué se detectó?' },
  { id: 'modelo', titulo: '3. Modelo de riesgo', pregunta: '¿Cómo se calcula?' },
]

type TipoArchivo = 'inmuebles' | 'hogares' | 'eventos'
const TIPOS_ARCHIVO: Record<TipoArchivo, string> = {
  inmuebles: 'Inmuebles',
  hogares: 'Hogares (cada hogar debe tener su inmueble ya cargado)',
  eventos: 'Eventos históricos',
}

// Respuesta de POST /api/cargas.
type Informe = {
  tipo_archivo: TipoArchivo
  filas_leidas: number
  filas_validas: number
  errores: { fila: number; error: string }[]
  guardado: boolean
  confirmacion_requerida: boolean
}
// Respuesta de POST /api/riesgos/calcular.
type Recalculo = { total_inmuebles: number; por_nivel: Record<string, number>; incompletos: number; alertas_creadas: number }

const ESPERA_CALCULO = 120000
const MAX_ERRORES = 100
const fmt = (n: number) => n.toLocaleString('es-CO')

function mensajeDeError(err: unknown): string {
  if (!isAxiosError(err)) return 'Ocurrió un error inesperado.'
  if (!err.response) return 'No se pudo conectar con el servidor. Revise que esté encendido.'
  if (err.response.status === 403) return 'Tu perfil no puede cargar datos.'
  const detalle = err.response.data?.error?.detail ?? err.response.data?.detail
  if (typeof detalle === 'string') return detalle
  if (detalle?.errores?.length) return `El archivo tiene ${detalle.errores.length} errores. No se guardó nada.`
  return 'El servidor no pudo procesar el archivo.'
}

async function enviarArchivo(tipo: TipoArchivo, archivo: File, confirmar: boolean): Promise<Informe> {
  const datos = new FormData()
  datos.append('tipo_archivo', tipo)
  datos.append('archivo', archivo)
  datos.append('confirmar', String(confirmar))
  const { data } = await api.post<{ data: Informe }>('/cargas', datos, { timeout: ESPERA_CALCULO })
  return data.data
}

function CargarDatos() {
  const [tipo, setTipo] = useState<TipoArchivo>('inmuebles')
  const [archivo, setArchivo] = useState<File | null>(null)
  const [informe, setInforme] = useState<Informe | null>(null)
  const [ocupado, setOcupado] = useState<'' | 'revisando' | 'guardando' | 'calculando'>('')
  const [error, setError] = useState('')
  const [recalculo, setRecalculo] = useState<Recalculo | null>(null)

  const reiniciar = () => { setInforme(null); setError(''); setRecalculo(null) }

  async function revisar(e: FormEvent) {
    e.preventDefault()
    if (!archivo) return
    reiniciar(); setOcupado('revisando')
    try { setInforme(await enviarArchivo(tipo, archivo, false)) }
    catch (err) { setError(mensajeDeError(err)) }
    finally { setOcupado('') }
  }

  async function guardar() {
    if (!archivo || !informe) return
    if (!window.confirm(`Se guardarán ${fmt(informe.filas_validas)} filas de ${TIPOS_ARCHIVO[tipo].toLowerCase()} en la base de datos. ¿Continuar?`)) return
    setError(''); setOcupado('guardando')
    try { setInforme(await enviarArchivo(tipo, archivo, true)) }
    catch (err) { setError(mensajeDeError(err)) }
    finally { setOcupado('') }
  }

  async function recalcular() {
    setError(''); setOcupado('calculando')
    try {
      const { data } = await api.post<{ data: Recalculo }>('/riesgos/calcular', undefined, { timeout: ESPERA_CALCULO })
      await api.post('/plan/generar', undefined, { timeout: ESPERA_CALCULO })
      olvidarDatos()
      setRecalculo(data.data)
    } catch (err) { setError(mensajeDeError(err)) }
    finally { setOcupado('') }
  }

  const paso = recalculo ? 4 : informe?.guardado ? 3 : informe ? 2 : 1
  // Resumen por tipo de error: el texto antes de los dos puntos (por ejemplo,
  // "id_inmueble duplicado dentro del archivo"), con cuántas filas lo tienen.
  const errores = informe ? [...informe.errores].sort((a, b) => a.fila - b.fila) : []
  const porTipo = Object.entries(errores.reduce<Record<string, number>>((r, e) => {
    const clave = e.error.split(':')[0].trim(); r[clave] = (r[clave] ?? 0) + 1; return r
  }, {})).sort((a, b) => b[1] - a[1])
  const sinErrores = informe && informe.errores.length === 0

  return <div className="cal-carga">
    <ol className="cal-pasos" aria-label="Pasos de la carga">
      {['Revisar el archivo', 'Guardar en la base', 'Recalcular riesgo y plan'].map((t, i) =>
        <li key={t} className={paso > i + 1 ? 'hecho' : paso === i + 1 ? 'actual' : undefined} aria-current={paso === i + 1 ? 'step' : undefined}>
          <b>{paso > i + 1 ? '✓' : i + 1}</b>{t}
        </li>)}
    </ol>

    <form className="pub-card cal-form" onSubmit={revisar}>
      <h3>Paso 1. Elija el archivo y revíselo</h3>
      <p className="pub-muted">La revisión no guarda nada: solo dice qué filas sirven y cuáles tienen errores. Formatos: CSV, TXT (separado por tabulador, punto y coma o coma), Excel .xlsx (primera hoja) o JSON (lista de registros). La primera fila o las claves deben ser las columnas de PLAN.md; los textos, en UTF-8.</p>
      <div className="cal-campos">
        <label>Tipo de archivo
          <select value={tipo} onChange={e => { setTipo(e.target.value as TipoArchivo); reiniciar() }} disabled={Boolean(ocupado)}>
            {(Object.keys(TIPOS_ARCHIVO) as TipoArchivo[]).map(t => <option key={t} value={t}>{TIPOS_ARCHIVO[t]}</option>)}
          </select>
        </label>
        <label>Archivo (CSV, Excel, JSON o TXT)
          <input type="file" accept=".csv,.txt,.xlsx,.json,text/csv,text/plain,application/json,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" disabled={Boolean(ocupado)}
            onChange={e => { setArchivo(e.target.files?.[0] ?? null); reiniciar() }} />
        </label>
        <button type="submit" className="cal-boton" disabled={!archivo || Boolean(ocupado)}>
          {ocupado === 'revisando' ? 'Revisando…' : 'Revisar archivo'}
        </button>
      </div>
    </form>

    {error && <p className="cal-error" role="alert">{error}</p>}

    {informe && <div className="pub-card" aria-live="polite">
      <h3>Resultado de la revisión</h3>
      <div className="ind-cifras">
        <div className="ind-cifra"><b>{fmt(informe.filas_leidas)}</b><span>filas leídas</span></div>
        <div className="ind-cifra verde"><b>{fmt(informe.filas_validas)}</b><span>filas válidas</span></div>
        <div className={`ind-cifra${informe.errores.length ? ' rojo' : ' verde'}`}><b>{fmt(informe.errores.length)}</b><span>errores encontrados</span></div>
      </div>

      {informe.errores.length > 0 && <>
        <p className="cal-aviso rojo">El archivo tiene errores. <b>No se puede guardar</b> hasta corregirlos y revisarlo de nuevo.</p>
        <h4>Errores por tipo</h4>
        <ul className="cal-resumen">{porTipo.map(([k, n]) => <li key={k}><b>{fmt(n)}</b> {k}</li>)}</ul>
        <h4>Detalle por fila</h4>
        <div className="pub-table-wrap cal-errores"><table><thead><tr><th className="num">Fila</th><th>Qué pasa</th></tr></thead><tbody>
          {errores.slice(0, MAX_ERRORES).map((e, i) => <tr key={`${e.fila}-${i}`}><td className="num">{e.fila}</td><td>{e.error}</td></tr>)}
        </tbody></table></div>
        {informe.errores.length > MAX_ERRORES && <p className="pub-muted">Se muestran los primeros {MAX_ERRORES} de {fmt(informe.errores.length)} errores.</p>}
      </>}

      {sinErrores && !informe.guardado && <div className="cal-accion">
        <p className="cal-aviso verde">El archivo está listo: {fmt(informe.filas_validas)} filas sin errores.</p>
        <button type="button" className="cal-boton" onClick={guardar} disabled={Boolean(ocupado)}>
          {ocupado === 'guardando' ? 'Guardando…' : `Paso 2. Guardar ${fmt(informe.filas_validas)} filas`}
        </button>
      </div>}

      {informe.guardado && !recalculo && <div className="cal-accion">
        <p className="cal-aviso verde">Se guardaron {fmt(informe.filas_validas)} filas. Ahora recalcule para que el riesgo, el plan y todas las pantallas usen los datos nuevos.</p>
        <button type="button" className="cal-boton" onClick={recalcular} disabled={Boolean(ocupado)}>
          {ocupado === 'calculando' ? 'Recalculando… (puede tardar)' : 'Paso 3. Recalcular riesgo y plan'}
        </button>
      </div>}
    </div>}

    {recalculo && <div className="pub-card" aria-live="polite">
      <h3>Riesgo y plan recalculados</h3>
      <div className="ind-cifras">
        <div className="ind-cifra"><b>{fmt(recalculo.total_inmuebles)}</b><span>inmuebles con riesgo calculado</span></div>
        <div className="ind-cifra rojo"><b>{fmt(recalculo.por_nivel.critico ?? 0)}</b><span>en riesgo crítico</span></div>
        <div className="ind-cifra"><b>{fmt(recalculo.alertas_creadas)}</b><span>alertas nuevas de calidad</span></div>
      </div>
      <div className="cal-accion">
        <p className="cal-aviso verde">Listo. Recargue la página para ver las cifras nuevas en todas las pantallas.</p>
        <button type="button" className="cal-boton" onClick={() => window.location.reload()}>Ver cifras actualizadas</button>
      </div>
    </div>}

    <div className="pub-card">
      <h3>Qué hace el sistema al cargar un archivo</h3>
      <ul className="cal-reglas">
        <li><b>Corrige</b> los barrios escritos de distintas formas y las coordenadas invertidas (latitud y longitud cambiadas).</li>
        <li><b>Rechaza</b> filas duplicadas, dentro del archivo o que ya existen en la base.</li>
        <li><b>Rechaza</b> referencias que no existen: una zona o un inmueble que no está en la base.</li>
        <li><b>Revisa</b> que estén todas las columnas y que cada valor sea válido.</li>
        <li><b>No inventa datos:</b> lo que falta queda vacío y, al recalcular, genera una alerta para pedir visita.</li>
      </ul>
    </div>
  </div>
}

function Calidad({ d }: { d: Datos }) {
  const total = Object.values(d.alertasPorTipo).reduce((a, b) => a + b, 0)
  const incompletos = d.inmuebles.filter(i => i.est).length
  return <>
    <div className="ind-cifras">
      <div className="ind-cifra rojo"><b>{fmt(total)}</b><span>alertas de calidad</span></div>
      <div className="ind-cifra"><b>{fmt(incompletos)}</b><span>inmuebles con puntaje incompleto</span></div>
      <div className="ind-cifra"><b>{fmt(d.inmuebles.length)}</b><span>inmuebles con riesgo calculado</span></div>
    </div>
    <div className="pub-card"><h3>Qué se detectó</h3><div className="pub-table-wrap"><table><thead><tr><th>Tipo de alerta</th><th className="num">Casos</th></tr></thead><tbody>
      {Object.entries(d.alertasPorTipo).sort((a, b) => b[1] - a[1]).map(([k, v]) => <tr key={k}><td>{TIPOS_ALERTA[k] ?? k}</td><td className="num">{fmt(v)}</td></tr>)}
      <tr><td><b>Total de alertas</b></td><td className="num"><b>{fmt(total)}</b></td></tr>
    </tbody></table></div>
      <p className="pub-muted">Las inconsistencias se marcan, no se borran. Un dato que falta nunca cuenta como cero: su peso se reparte entre los datos que sí existen.</p></div>
  </>
}

function Modelo() {
  return <div className="pub-card"><h3>Modelo de riesgo (explicable)</h3>
    <p><b>Riesgo = (Amenaza ÷ 100) × (0,5·Vulnerabilidad física + 0,5·Vulnerabilidad social) × Exposición</b>, de 0 a 100.</p>
    <p><b>Niveles:</b> crítico ≥ 40 · alto ≥ 25 · medio ≥ 15 · bajo &lt; 15</p>
    <h4>Amenaza</h4><div>Tipo y nivel del lugar, distancia al cauce o a la vegetación, y pendiente. El muro de contención multiplica la amenaza de deslizamiento por 0,7.</div>
    <h4>Vulnerabilidad física</h4><div>Estado 35 % · material 30 % · eventos previos 20 % · alcantarillado 10 % · ocupación 5 %</div>
    <h4>Vulnerabilidad social (hogar más frágil)</h4><div>Personas que necesitan ayuda (menores de 5 años, adultos mayores y personas con discapacidad) 50 % · SISBÉN 30 % · tenencia 20 %. Si el inmueble no tiene hogares, cuenta solo la vulnerabilidad física.</div>
    <h4>Exposición</h4><div>Residencial y mixto: 0,5 + 0,5 × (personas − 1) ÷ 9, máximo 1. Comercial: 0,4.</div>
    <p className="pub-muted">Los datos son sintéticos: los barrios existen, pero los inmuebles, hogares, zonas y eventos son inventados para la prueba.</p></div>
}

export default function VistaModelo({ d }: { d: Datos }) {
  const [pestana, setPestana] = useState<Pestana>('cargar')
  return <div className="ind-page">
    <header className="ind-cabecera">
      <h2>Datos, calidad y modelo</h2>
      <p>Cargue los datos, revise qué se detectó y vea cómo se calcula el riesgo.</p>
    </header>
    <div className="ind-pestanas cal-pestanas" role="tablist" aria-label="Secciones de datos y modelo">
      {PESTANAS.map(p => <button key={p.id} type="button" role="tab" id={`tab-${p.id}`} aria-selected={pestana === p.id}
        aria-controls={`panel-${p.id}`} className={pestana === p.id ? 'activa' : undefined} onClick={() => setPestana(p.id)}>
        <b>{p.titulo}</b><span>{p.pregunta}</span>
      </button>)}
    </div>
    <section className="ind-panel" role="tabpanel" id={`panel-${pestana}`} aria-labelledby={`tab-${pestana}`}>
      {pestana === 'cargar' && <CargarDatos />}
      {pestana === 'calidad' && <Calidad d={d} />}
      {pestana === 'modelo' && <Modelo />}
    </section>
  </div>
}
