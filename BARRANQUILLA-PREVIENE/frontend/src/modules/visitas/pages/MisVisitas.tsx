import { useEffect, useState, type FormEvent } from 'react'
import { isAxiosError } from 'axios'
import { ArrowRight, CheckCircle2, ClipboardList, Home, MapPin, RefreshCw, ShieldCheck } from 'lucide-react'
import { api, obtenerConMeta } from '../../../services/api'
import './MisVisitas.css'

type EstadoVisita = 'asignada' | 'en_proceso' | 'completada'
type Visita = {
  id_visita: number
  id_inmueble: string
  motivo: string
  estado_visita: EstadoVisita
  fecha_limite: string | null
  creada_en: string
}
type Hogar = {
  id_hogar: string
  num_personas: number
  menores_5: number
  adultos_mayores: number
  personas_discapacidad: number
  acepta_notificaciones: boolean
}
type DetalleVisita = {
  visita: Visita
  inmueble: {
    id_inmueble: string
    direccion_aprox: string
    barrio: string
    localidad: string
    material_predominante: string | null
    estado_estructural: string | null
    tiene_alcantarillado: boolean | null
  }
  hogares: Hogar[]
}
type FormularioHogar = Hogar & {
  num_personas_input: string
  menores_5_input: string
  adultos_mayores_input: string
  personas_discapacidad_input: string
}
type ApiRespuesta<T> = { data: T; meta?: { total: number } }

const MATERIALES = ['Bloque/concreto', 'Bahareque', 'Madera', 'Materiales recuperados', 'Mixto']
const ESTADOS = ['Bueno', 'Regular', 'Malo']

function errorDeApi(error: unknown): string {
  if (isAxiosError(error)) {
    const detalle = error.response?.data?.error?.detail ?? error.response?.data?.detail
    if (typeof detalle === 'string') return detalle
  }
  return 'No se pudo guardar la visita. Comprueba tu conexión e inténtalo otra vez.'
}

export default function MisVisitas() {
  const [visitas, setVisitas] = useState<Visita[]>([])
  const [detalles, setDetalles] = useState<Record<number, DetalleVisita>>({})
  const [abierta, setAbierta] = useState<number | null>(null)
  const [cargando, setCargando] = useState(true)
  const [guardando, setGuardando] = useState<number | null>(null)
  const [error, setError] = useState('')

  async function cargarVisitas() {
    const respuesta = await obtenerConMeta<Visita[], { total: number }>('/mis-visitas?page=1&page_size=100')
    setVisitas(respuesta.data)
  }

  useEffect(() => {
    let vivo = true
    Promise.resolve()
      .then(() => cargarVisitas())
      .then(() => { if (vivo) setError('') })
      .catch(reason => { if (vivo) setError(errorDeApi(reason)) })
      .finally(() => { if (vivo) setCargando(false) })
    return () => { vivo = false }
  }, [])

  async function abrirFormulario(visita: Visita) {
    setError('')
    if (abierta === visita.id_visita) {
      setAbierta(null)
      return
    }
    setAbierta(visita.id_visita)
    if (detalles[visita.id_visita]) return
    try {
      const { data } = await api.get<ApiRespuesta<DetalleVisita>>(`/mis-visitas/${visita.id_visita}`)
      setDetalles(actual => ({ ...actual, [visita.id_visita]: data.data }))
    } catch (reason) {
      setError(errorDeApi(reason))
      setAbierta(null)
    }
  }

  async function cambiarEstado(visita: Visita, siguiente: 'en_proceso' | 'completada', datos?: Record<string, unknown>) {
    setGuardando(visita.id_visita)
    setError('')
    try {
      await api.put(`/visitas/${visita.id_visita}`, { estado_visita: siguiente, ...datos })
      await cargarVisitas()
      setAbierta(null)
      setDetalles(actual => {
        const copia = { ...actual }
        delete copia[visita.id_visita]
        return copia
      })
    } catch (reason) {
      setError(errorDeApi(reason))
    } finally {
      setGuardando(null)
    }
  }

  return <section className="mv-page" aria-labelledby="mv-title">
    <header className="mv-hero">
      <div className="mv-hero__icon"><ClipboardList size={23} /></div>
      <div><span>Trabajo de campo · vista móvil</span><h2 id="mv-title">Mis visitas asignadas</h2>
        <p>Consulta la dirección aproximada, registra condiciones de la vivienda y cierra la visita desde tu celular.</p></div>
      <button type="button" className="mv-refresh" aria-label="Actualizar visitas" onClick={() => { setCargando(true); cargarVisitas().catch(reason => setError(errorDeApi(reason))).finally(() => setCargando(false)) }}>
        <RefreshCw size={17} /> Actualizar
      </button>
    </header>
    {error && <p className="mv-error" role="alert">{error}</p>}
    {cargando && <p className="mv-info" role="status">Cargando tus visitas…</p>}
    {!cargando && !error && !visitas.length && <div className="mv-empty"><CheckCircle2 size={26} /><h3>No tienes visitas asignadas</h3><p>Cuando la oficina te asigne una tarea, aparecerá aquí.</p></div>}
    <div className="mv-list">
      {visitas.map(visita => {
        const detalle = detalles[visita.id_visita]
        const ocupada = guardando === visita.id_visita
        return <article className={`mv-card mv-card--${visita.estado_visita}`} key={visita.id_visita}>
          <div className="mv-card__top">
            <div className="mv-card__id"><span className="mv-number">Visita #{visita.id_visita}</span><span className={`mv-state mv-state--${visita.estado_visita}`}>{visita.estado_visita.replace('_', ' ')}</span></div>
            <h3>{visita.motivo}</h3>
            <div className="mv-meta"><span><Home size={15} />{visita.id_inmueble}</span>{visita.fecha_limite && <span><MapPin size={15} />Fecha límite: {visita.fecha_limite}</span>}</div>
          </div>
          {visita.estado_visita === 'asignada' && <button type="button" className="mv-primary" disabled={ocupada} onClick={() => cambiarEstado(visita, 'en_proceso')}>
            <ArrowRight size={16} /> {ocupada ? 'Actualizando…' : 'Iniciar visita'}
          </button>}
          {visita.estado_visita === 'en_proceso' && <button type="button" className="mv-primary" disabled={ocupada} onClick={() => abrirFormulario(visita)}>
            <ClipboardList size={16} /> {abierta === visita.id_visita ? 'Cerrar formulario' : 'Registrar datos y completar'}
          </button>}
          {visita.estado_visita === 'completada' && <p className="mv-completed"><CheckCircle2 size={16} /> Visita completada</p>}
          {abierta === visita.id_visita && detalle && <FormularioVisita
            detalle={detalle}
            guardando={ocupada}
            onCancel={() => setAbierta(null)}
            onSave={datos => cambiarEstado(visita, 'completada', datos)}
          />}
          {abierta === visita.id_visita && !detalle && <p className="mv-info" role="status">Cargando datos de la vivienda…</p>}
        </article>
      })}
    </div>
    <aside className="mv-privacy"><ShieldCheck size={17} /><span>Solo verás hogares de visitas asignadas a tu usuario. Los cambios quedan auditados y actualizan el cálculo de riesgo.</span></aside>
  </section>
}

function FormularioVisita({ detalle, guardando, onCancel, onSave }: {
  detalle: DetalleVisita
  guardando: boolean
  onCancel: () => void
  onSave: (datos: Record<string, unknown>) => void
}) {
  const [material, setMaterial] = useState(detalle.inmueble.material_predominante ?? '')
  const [estado, setEstado] = useState(detalle.inmueble.estado_estructural ?? '')
  const [alcantarillado, setAlcantarillado] = useState(
    detalle.inmueble.tiene_alcantarillado === null ? '' : String(detalle.inmueble.tiene_alcantarillado),
  )
  const [hogares, setHogares] = useState<FormularioHogar[]>(() => detalle.hogares.map(hogar => ({
    ...hogar,
    num_personas_input: String(hogar.num_personas),
    menores_5_input: String(hogar.menores_5),
    adultos_mayores_input: String(hogar.adultos_mayores),
    personas_discapacidad_input: String(hogar.personas_discapacidad),
  })))
  const [formError, setFormError] = useState('')

  function guardar(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFormError('')
    const original = detalle.inmueble
    const nuevoMaterial = material || null
    const nuevoEstado = estado || null
    const nuevoAlcantarillado = alcantarillado === '' ? null : alcantarillado === 'true'
    const cambios: Record<string, unknown> = {}
    if (nuevoMaterial !== original.material_predominante) cambios.material_predominante = nuevoMaterial
    if (nuevoEstado !== original.estado_estructural) cambios.estado_estructural = nuevoEstado
    if (nuevoAlcantarillado !== original.tiene_alcantarillado) cambios.tiene_alcantarillado = nuevoAlcantarillado
    let validationError = ''
    const hogaresActualizados = hogares.flatMap((hogar, index) => {
      const base = detalle.hogares[index]
      const nuevo = {
        num_personas: Number(hogar.num_personas_input),
        menores_5: Number(hogar.menores_5_input),
        adultos_mayores: Number(hogar.adultos_mayores_input),
        personas_discapacidad: Number(hogar.personas_discapacidad_input),
        acepta_notificaciones: hogar.acepta_notificaciones,
      }
      if (Object.values(nuevo).some(value => typeof value === 'number' && (!Number.isInteger(value) || value < 0))) {
        validationError = 'Los conteos de personas deben ser números enteros no negativos.'
        return []
      }
      if ([nuevo.menores_5, nuevo.adultos_mayores, nuevo.personas_discapacidad].some(value => value > nuevo.num_personas)) {
        validationError = `Los grupos vulnerables no pueden superar el total de personas del hogar ${hogar.id_hogar}.`
        return []
      }
      const datos: Record<string, unknown> = { id_hogar: hogar.id_hogar }
      if (nuevo.num_personas !== base.num_personas) datos.num_personas = nuevo.num_personas
      if (nuevo.menores_5 !== base.menores_5) datos.menores_5 = nuevo.menores_5
      if (nuevo.adultos_mayores !== base.adultos_mayores) datos.adultos_mayores = nuevo.adultos_mayores
      if (nuevo.personas_discapacidad !== base.personas_discapacidad) datos.personas_discapacidad = nuevo.personas_discapacidad
      if (nuevo.acepta_notificaciones !== base.acepta_notificaciones) datos.acepta_notificaciones = nuevo.acepta_notificaciones
      return Object.keys(datos).length > 1 ? [datos] : []
    })
    if (validationError) {
      setFormError(validationError)
      return
    }
    onSave({ ...cambios, hogares: hogaresActualizados })
  }

  function cambiarHogar(index: number, field: keyof FormularioHogar, value: string | boolean) {
    setHogares(actual => actual.map((hogar, i) => i === index ? { ...hogar, [field]: value } : hogar))
  }

  return <form className="mv-form" onSubmit={guardar}>
    <div className="mv-address"><MapPin size={16} /><span><b>{detalle.inmueble.direccion_aprox}</b><small>{detalle.inmueble.barrio} · {detalle.inmueble.localidad}</small></span></div>
    <h4>Condición del inmueble</h4>
    <div className="mv-fields">
      <label className="pub-field">Material predominante
        <select value={material} onChange={event => setMaterial(event.target.value)}><option value="">Sin dato</option>{MATERIALES.map(value => <option key={value}>{value}</option>)}</select>
      </label>
      <label className="pub-field">Estado estructural
        <select value={estado} onChange={event => setEstado(event.target.value)}><option value="">Sin dato</option>{ESTADOS.map(value => <option key={value}>{value}</option>)}</select>
      </label>
      <label className="pub-field">Tiene alcantarillado
        <select value={alcantarillado} onChange={event => setAlcantarillado(event.target.value)}><option value="">Sin dato</option><option value="true">Sí</option><option value="false">No</option></select>
      </label>
    </div>
    <h4>Verificación de hogares</h4>
    {hogares.length ? hogares.map((hogar, index) => <fieldset className="mv-household" key={hogar.id_hogar}>
      <legend>{hogar.id_hogar}</legend>
      <div className="mv-household__counts">
        <label>Personas<input required type="number" min="0" max="255" step="1" value={hogar.num_personas_input} onChange={event => cambiarHogar(index, 'num_personas_input', event.target.value)} /></label>
        <label>Menores de 5<input required type="number" min="0" max="255" step="1" value={hogar.menores_5_input} onChange={event => cambiarHogar(index, 'menores_5_input', event.target.value)} /></label>
        <label>Adultos mayores<input required type="number" min="0" max="255" step="1" value={hogar.adultos_mayores_input} onChange={event => cambiarHogar(index, 'adultos_mayores_input', event.target.value)} /></label>
        <label>Personas con discapacidad<input required type="number" min="0" max="255" step="1" value={hogar.personas_discapacidad_input} onChange={event => cambiarHogar(index, 'personas_discapacidad_input', event.target.value)} /></label>
      </div>
      <label className="mv-consent"><input type="checkbox" checked={hogar.acepta_notificaciones} onChange={event => cambiarHogar(index, 'acepta_notificaciones', event.target.checked)} /> Autoriza recibir notificaciones</label>
    </fieldset>) : <p className="mv-info">Este inmueble no tiene hogares registrados.</p>}
    {formError && <p className="mv-error" role="alert">{formError}</p>}
    <div className="mv-form__actions">
      <button type="button" className="mv-secondary" onClick={onCancel}>Volver</button>
      <button type="submit" className="mv-primary" disabled={guardando}><CheckCircle2 size={16} />{guardando ? 'Guardando…' : 'Guardar y completar visita'}</button>
    </div>
  </form>
}