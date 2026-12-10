import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { isAxiosError } from 'axios'
import { ArrowRight, BellRing, Calculator, CheckCircle2, ClipboardList, CloudRain, FileText, MapPin, Send, UsersRound } from 'lucide-react'
import { enviar, obtenerConMeta } from '../../../services/api'
import type { Datos, Inmueble } from '../datos'
import { QUEHACER } from '../datos'
import Ficha from './Ficha'
import './CentroComunitario.css'
import geojsonText from '../../dashboard/pages/data/zonas_amenaza.geojson?raw'

type Usuario = {
  id_usuario: number
  nombre: string
  rol: string
  activo: boolean
}
type Visita = {
  id_visita: number
  id_inmueble: string
  id_usuario: number
  motivo: string
  estado_visita: 'asignada' | 'en_proceso' | 'completada'
  fecha_limite: string | null
  creada_en: string
}
type ZonaUmbral = {
  id_zona: string
  nombre_zona: string
  umbral_lluvia_mm_h: number | null
}
type LecturaPrueba = { zona: string; mmH: number; excede: boolean; fecha: string }
type EnvioPrueba = { id: string; zona: string; canal: string; destinatarios: number; fecha: string }
type Canal = 'WhatsApp' | 'SMS' | 'Llamada automatizada' | 'Correo' | 'Notificación push'
type ConsentimientosZona = { id_zona: string; hogares_consentidos: number }

const GEOJSON = JSON.parse(geojsonText) as { features: { geometry: { type: string }; properties: ZonaUmbral & { elemento: string } }[] }
const zonasPorId = new Map<string, ZonaUmbral>()
for (const feature of GEOJSON.features) {
  const properties = feature.properties
  if (feature.geometry.type === 'Polygon' && properties.elemento === 'zona' && !zonasPorId.has(properties.id_zona)) {
    zonasPorId.set(properties.id_zona, properties)
  }
}
const UMBRALES = [...zonasPorId.values()].sort((a, b) => a.id_zona.localeCompare(b.id_zona))
const CANALES: Canal[] = ['WhatsApp', 'SMS', 'Llamada automatizada', 'Correo', 'Notificación push']
const numero = new Intl.NumberFormat('es-CO')
const cop = new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 })
const costoNoNegativo = (valor: string): number | null => {
  if (!valor.trim()) return null
  const numeroIngresado = Number(valor)
  return Number.isFinite(numeroIngresado) && numeroIngresado >= 0 ? numeroIngresado : null
}

function errorDeApi(error: unknown): string {
  if (isAxiosError(error)) {
    const detail = error.response?.data?.error?.detail ?? error.response?.data?.detail
    if (error.response?.status === 404 && detail === 'Hogar no encontrado.') {
      return 'La API todavía no reconoce el resumen de consentimiento por zona. Reinicia el servidor con el código actualizado.'
    }
    if (typeof detail === 'string') return detail
  }
  return 'No se pudo completar la operación. Revisa la conexión con el servidor e inténtalo otra vez.'
}

export default function CentroComunitario({ d }: { d: Datos }) {
  const [consentimientos, setConsentimientos] = useState<ConsentimientosZona[]>([])
  const [usuarios, setUsuarios] = useState<Usuario[]>([])
  const [visitas, setVisitas] = useState<Visita[]>([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [idZona, setIdZona] = useState(UMBRALES.find(z => z.umbral_lluvia_mm_h !== null)?.id_zona ?? '')
  const [canal, setCanal] = useState<Canal>('WhatsApp')
  const [lluvia, setLluvia] = useState('')
  const [lectura, setLectura] = useState<LecturaPrueba | null>(null)
  const [envios, setEnvios] = useState<EnvioPrueba[]>([])
  const [ficha, setFicha] = useState<Inmueble | null>(null)
  const [inmuebleFicha, setInmuebleFicha] = useState('')
  const [costoMitigacion, setCostoMitigacion] = useState('')
  const [costoReubicacion, setCostoReubicacion] = useState('')
  const [idInmuebleVisita, setIdInmuebleVisita] = useState('')
  const [idUsuarioVisita, setIdUsuarioVisita] = useState('')
  const [motivoVisita, setMotivoVisita] = useState('')
  const [fechaVisita, setFechaVisita] = useState('')
  const [guardandoVisita, setGuardandoVisita] = useState(false)
  const [errorVisita, setErrorVisita] = useState('')
  const secuenciaEnvio = useRef(0)
  const zona = UMBRALES.find(item => item.id_zona === idZona)
  const zonaPlan = d.zonaPlan[idZona]
  const hogaresConConsentimiento = consentimientos.find(item => item.id_zona === idZona)?.hogares_consentidos ?? 0
  const totalCriticos = d.plan.reduce((total, item) => total + item.criticos_antes, 0)
  const costoMitigacionNum = costoNoNegativo(costoMitigacion)
  const costoReubicacionNum = costoNoNegativo(costoReubicacion)
  const costoPlan = d.plan.reduce((total, item) => {
    if (item.medida === 'mitigar' && costoMitigacionNum !== null) return total + item.criticos_antes * costoMitigacionNum
    if (item.medida === 'reubicar' && costoReubicacionNum !== null) return total + item.criticos_antes * costoReubicacionNum
    return total
  }, 0)
  const personalCampo = usuarios.filter(user => user.rol === 'campo' && user.activo)
  const inmueblesParaFicha = useMemo(
    () => [...d.inmuebles].sort((a, b) => b.p - a.p).filter(inmueble => inmueble.n === 'critico' || inmueble.n === 'alto'),
    [d.inmuebles],
  )
  const excedeUmbral = Boolean(lectura && lectura.zona === idZona && zona?.umbral_lluvia_mm_h !== null && lectura.excede)

  async function cargarDatos() {
    const [respuestaConsentimientos, respuestaUsuarios, respuestaVisitas] = await Promise.all([
      obtenerConMeta<ConsentimientosZona[], Record<string, never>>('/hogares/consentimiento-por-zona'),
      obtenerConMeta<Usuario[], { total: number }>('/usuarios?page=1&page_size=200'),
      obtenerConMeta<Visita[], { total: number }>('/visitas?page=1&page_size=20'),
    ])
    setConsentimientos(respuestaConsentimientos.data)
    setUsuarios(respuestaUsuarios.data)
    setVisitas(respuestaVisitas.data)
  }

  useEffect(() => {
    let vivo = true
    Promise.resolve()
      .then(() => cargarDatos())
      .then(() => { if (vivo) setError('') })
      .catch(reason => { if (vivo) setError(errorDeApi(reason)) })
      .finally(() => { if (vivo) setCargando(false) })
    return () => { vivo = false }
  }, [])

  function simularLectura() {
    if (!zona || zona.umbral_lluvia_mm_h === null || lluvia === '' || !Number.isFinite(Number(lluvia))) return
    const mmH = Number(lluvia)
    setLectura({ zona: idZona, mmH, excede: mmH > zona.umbral_lluvia_mm_h, fecha: new Date().toLocaleString('es-CO') })
  }

  function simularAviso() {
    if (!zona || !zonaPlan || !excedeUmbral || !hogaresConConsentimiento) return
    const envio: EnvioPrueba = {
      id: String(++secuenciaEnvio.current),
      zona: `${idZona} · ${zona.nombre_zona}`,
      canal,
      destinatarios: hogaresConConsentimiento,
      fecha: new Date().toLocaleString('es-CO'),
    }
    setEnvios(current => [envio, ...current])
  }

  async function asignarVisita(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setGuardandoVisita(true)
    setErrorVisita('')
    try {
      await enviar('/visitas', {
        id_inmueble: idInmuebleVisita,
        id_usuario: Number(idUsuarioVisita),
        motivo: motivoVisita.trim(),
        fecha_limite: fechaVisita || null,
      })
      await cargarDatos()
      setMotivoVisita('')
      setFechaVisita('')
    } catch (reason) {
      setErrorVisita(errorDeApi(reason))
    } finally {
      setGuardandoVisita(false)
    }
  }

  const lecturaActual = lectura?.zona === idZona ? lectura : null
  const tipoAmenaza = zonaPlan?.tipo_amenaza

  return <section className="cc-page" aria-labelledby="cc-titulo">
    <header className="cc-hero">
      <div className="cc-hero__copy">
        <span className="cc-eyebrow"><UsersRound size={15} /> Gestión del riesgo · trabajo con la comunidad</span>
        <h2 id="cc-titulo">Centro comunitario</h2>
        <p>Comunica alertas, prepara fichas familiares, compara escenarios del plan y coordina las visitas de campo.</p>
      </div>
      <div className="cc-hero__badge"><ShieldIcon /> <span>Herramientas para funcionarios</span></div>
    </header>

    {error && <p className="cc-error" role="alert">{error}</p>}
    {cargando && <p className="cc-loading" role="status">Cargando hogares, usuarios y visitas…</p>}

    <div className="cc-grid">
      <section className="cc-card cc-card--wide" aria-labelledby="cc-alerta-titulo">
        <div className="cc-card__heading">
          <span className="cc-icon cc-icon--rain"><CloudRain size={19} /></span>
          <div><h3 id="cc-alerta-titulo">Alerta por umbral de lluvia</h3><p>Prueba el flujo con una lectura manual; no hay sensor en tiempo real conectado.</p></div>
        </div>
        <div className="cc-alert-form">
          <label className="pub-field">Zona con umbral configurado
            <select value={idZona} onChange={event => { setIdZona(event.target.value); setLluvia('') }}>
              {UMBRALES.filter(item => item.umbral_lluvia_mm_h !== null).map(item =>
                <option key={item.id_zona} value={item.id_zona}>{item.id_zona} · {item.nombre_zona}</option>,
              )}
            </select>
          </label>
          <label className="pub-field">Lectura de prueba (mm/h)
            <input type="number" min="0" step="0.1" value={lluvia} onChange={event => setLluvia(event.target.value)} placeholder="Ej. 25" />
          </label>
          <div className="cc-threshold">
            <small>Umbral de referencia</small>
            <strong>{zona?.umbral_lluvia_mm_h === null || zona?.umbral_lluvia_mm_h === undefined ? 'Sin configurar' : `${numero.format(zona.umbral_lluvia_mm_h)} mm/h`}</strong>
          </div>
          <button type="button" className="fn-btn" disabled={!zona || zona.umbral_lluvia_mm_h === null || lluvia === ''} onClick={simularLectura}>
            <CloudRain size={15} /> Evaluar lectura de prueba
          </button>
        </div>
        {lecturaActual && <div className={`cc-reading ${lecturaActual.excede ? 'cc-reading--alert' : 'cc-reading--ok'}`} role="status">
          {lecturaActual.excede ? <BellRing size={18} /> : <CheckCircle2 size={18} />}
          <div><strong>{lecturaActual.excede ? 'Umbral superado en la simulación' : 'Lectura bajo el umbral'}</strong>
            <span>{lecturaActual.mmH} mm/h · {lecturaActual.fecha} · Solo demostración, no es una alerta real.</span></div>
        </div>}
        {lecturaActual?.excede && <>
          <div className="cc-notify-form">
            <div><strong>Simular aviso a familias con consentimiento</strong><small>{numero.format(hogaresConConsentimiento)} hogares en esta zona aceptan notificaciones. No se mostrarán ni usarán sus datos de contacto.</small></div>
            <label className="pub-field">Canal de prueba
              <select value={canal} onChange={event => setCanal(event.target.value as Canal)}>
                {CANALES.map(option => <option key={option} value={option}>{option}</option>)}
              </select>
            </label>
            <button type="button" className="fn-btn" disabled={!hogaresConConsentimiento} onClick={simularAviso}>
              <Send size={14} /> Simular notificación
            </button>
          </div>
          {!hogaresConConsentimiento && <p className="cc-note">No hay hogares con consentimiento registrado para esta zona; no se puede simular un envío dirigido.</p>}
          {tipoAmenaza && <p className="cc-note"><strong>Recomendación:</strong> {QUEHACER[tipoAmenaza][0]}</p>}
        </>}
        <div className="cc-sim-history" aria-live="polite">
          {envios.map(envio => <div className="cc-sim-row" key={envio.id}><CheckCircle2 size={16} /><span><b>Simulación {envio.canal}</b><small>{envio.zona} · {envio.destinatarios} hogares consentidos · {envio.fecha}</small></span><em>No enviado</em></div>)}
        </div>
        <a className="cc-text-link" href="#alertas-envio">Consultar umbrales de todas las zonas <ArrowRight size={14} /></a>
      </section>

      <section className="cc-card" aria-labelledby="cc-ficha-titulo">
        <div className="cc-card__heading">
          <span className="cc-icon cc-icon--blue"><FileText size={19} /></span>
          <div><h3 id="cc-ficha-titulo">Ficha imprimible para la familia</h3><p>Nivel de riesgo, explicación y recomendaciones por amenaza.</p></div>
        </div>
        <label className="pub-field">Inmueble para la ficha
          <select value={inmuebleFicha} onChange={event => setInmuebleFicha(event.target.value)}>
            <option value="">Selecciona un inmueble</option>
            {inmueblesParaFicha.map(item => <option key={item.id} value={item.id}>{item.id} · {item.b} · {item.n}</option>)}
          </select>
        </label>
        <button type="button" className="fn-btn" disabled={!inmuebleFicha} onClick={() => setFicha(d.inmuebles.find(item => item.id === inmuebleFicha) ?? null)}>
          <FileText size={14} /> Preparar e imprimir ficha
        </button>
        <p className="cc-note">La ficha no incluye nombres, teléfonos ni otros datos de contacto.</p>
      </section>

      <section className="cc-card cc-card--wide" aria-labelledby="cc-costos-titulo">
        <div className="cc-card__heading">
          <span className="cc-icon cc-icon--gold"><Calculator size={19} /></span>
          <div><h3 id="cc-costos-titulo">Costeo referencial del plan</h3><p>Compara escenarios con costos unitarios que puedes ajustar para la demostración.</p></div>
        </div>
        <div className="cc-cost-inputs">
          <label className="pub-field">Costo estimado por inmueble · mitigar (COP)
            <input type="number" min="0" step="100000" value={costoMitigacion} onChange={event => setCostoMitigacion(event.target.value)} placeholder="Ingresa un valor" />
          </label>
          <label className="pub-field">Costo estimado por inmueble · reubicar (COP)
            <input type="number" min="0" step="100000" value={costoReubicacion} onChange={event => setCostoReubicacion(event.target.value)} placeholder="Ingresa un valor" />
          </label>
        </div>
        <div className="cc-cost-results">
          <article><span>Todos los críticos · mitigar</span><strong>{costoMitigacionNum === null ? 'Ingresa un costo' : cop.format(totalCriticos * costoMitigacionNum)}</strong><small>Escenario hipotético para {numero.format(totalCriticos)} inmuebles críticos.</small></article>
          <article><span>Todos los críticos · reubicar</span><strong>{costoReubicacionNum === null ? 'Ingresa un costo' : cop.format(totalCriticos * costoReubicacionNum)}</strong><small>Escenario hipotético para {numero.format(totalCriticos)} inmuebles críticos.</small></article>
          <article className="cc-cost-results__plan"><span>Medidas del plan actual</span><strong>{costoMitigacionNum === null || costoReubicacionNum === null ? 'Completa ambos costos' : cop.format(costoPlan)}</strong><small>Solo estima zonas de mitigación y reubicación; no incluye vigilar ni comunicar.</small></article>
        </div>
        <p className="cc-note">Estimación de demostración, no es presupuesto oficial ni cotización. Usa {numero.format(totalCriticos)} inmuebles críticos como base; la elegibilidad real requiere evaluación técnica.</p>
        <details className="cc-cost-detail">
          <summary>Ver comparación por zona</summary>
          <div className="cc-table-wrap"><table><thead><tr><th>Zona</th><th>Medida del plan</th><th>Críticos</th><th>Mitigar</th><th>Reubicar</th></tr></thead>
            <tbody>{d.plan.map(item => <tr key={item.id_zona}>
              <td><b>{item.id_zona}</b><small>{item.nombre_zona}</small></td><td>{item.medida}</td><td>{numero.format(item.criticos_antes)}</td>
              <td>{costoMitigacionNum === null ? '—' : cop.format(item.criticos_antes * costoMitigacionNum)}</td>
              <td>{costoReubicacionNum === null ? '—' : cop.format(item.criticos_antes * costoReubicacionNum)}</td>
            </tr>)}</tbody>
          </table></div>
        </details>
      </section>

      <section className="cc-card cc-card--wide" aria-labelledby="cc-visitas-titulo">
        <div className="cc-card__heading">
          <span className="cc-icon cc-icon--green"><ClipboardList size={19} /></span>
          <div><h3 id="cc-visitas-titulo">Coordinar visitas de campo</h3><p>Asigna inmuebles a funcionarios de campo desde este panel.</p></div>
        </div>
        <form className="cc-visit-form" onSubmit={asignarVisita}>
          <label className="pub-field">Inmueble
            <select required value={idInmuebleVisita} onChange={event => setIdInmuebleVisita(event.target.value)}>
              <option value="">Selecciona inmueble</option>
              {[...d.inmuebles].sort((a, b) => b.p - a.p).slice(0, 100).map(item => <option key={item.id} value={item.id}>{item.id} · {item.b} · {item.n}</option>)}
            </select>
          </label>
          <label className="pub-field">Funcionario de campo
            <select required value={idUsuarioVisita} onChange={event => setIdUsuarioVisita(event.target.value)}>
              <option value="">Selecciona funcionario</option>
              {personalCampo.map(user => <option key={user.id_usuario} value={user.id_usuario}>{user.nombre}</option>)}
            </select>
          </label>
          <label className="pub-field">Motivo de la visita
            <input required maxLength={255} value={motivoVisita} onChange={event => setMotivoVisita(event.target.value)} placeholder="Ej. Verificar condición estructural" />
          </label>
          <label className="pub-field">Fecha límite (opcional)
            <input type="date" value={fechaVisita} onChange={event => setFechaVisita(event.target.value)} />
          </label>
          <button type="submit" className="fn-btn" disabled={guardandoVisita || cargando || !personalCampo.length}>
            <ClipboardList size={14} /> {guardandoVisita ? 'Asignando…' : 'Asignar visita'}
          </button>
        </form>
        {errorVisita && <p className="cc-error" role="alert">{errorVisita}</p>}
        {!cargando && !personalCampo.length && <p className="cc-note">No hay usuarios de campo activos disponibles para asignar visitas.</p>}
        <div className="cc-visit-list">
          <h4>Visitas recientes</h4>
          {visitas.length ? visitas.slice(0, 6).map(visit => <article key={visit.id_visita}>
            <MapPin size={15} /><span><b>{visit.id_inmueble} · {visit.motivo}</b><small>Funcionario #{visit.id_usuario} · {visit.fecha_limite ? `Límite ${visit.fecha_limite}` : 'Sin fecha límite'}</small></span>
            <em className={`cc-state cc-state--${visit.estado_visita}`}>{visit.estado_visita.replace('_', ' ')}</em>
          </article>) : <p className="cc-note">No hay visitas asignadas todavía.</p>}
        </div>
        <a className="cc-text-link" href="#visitas">Abrir vista móvil de funcionario de campo <ArrowRight size={14} /></a>
      </section>
    </div>
    <p className="cc-privacy"><BellRing size={14} /> Los avisos aquí son simulados y no salen del navegador. Se cuentan únicamente hogares con consentimiento afirmativo registrado.</p>
    {ficha && <Ficha d={d} i={ficha} onCerrar={() => setFicha(null)} />}
  </section>
}

function ShieldIcon() {
  return <span className="cc-shield" aria-hidden="true"><CheckCircle2 size={16} /></span>
}
