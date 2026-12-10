import { useEffect, useState } from 'react'
import { api, obtener, obtenerConMeta, SESION_EXPIRADA } from '../../services/api'
import type { Nivel } from '../publico/niveles'

// Datos del panel de funcionarios. Todo sale del servidor, después de ingresar:
// /api/mapa, /api/riesgos, /api/plan, /api/plan/simulacion, /api/indicadores y /api/alertas.
// Nada de hogares va dentro del frontend.

export type Amenaza = 'inundacion' | 'deslizamiento' | 'incendio_forestal'
export type Medida = 'reubicar' | 'mitigar' | 'vigilar' | 'comunicar'
export type Inmueble = {
  id: string; lat: number; lng: number; z: string; b: string; loc: string; t: Amenaza; na: string
  p: number; n: Nivel; pos: number; m: Medida | null
  per: number; hog: number; men: number; may: number; dis: number
  // Factores del modelo de 0 a 1. Vacío si el dato no aplica (por ejemplo, la vulnerabilidad social de un local sin residentes).
  A: number; VF: number | null; VS: number | null; E: number
  dir: string; nuevo: boolean; est: boolean; x: string
}
export type ZonaPlan = {
  id_zona: string; nombre_zona: string; tipo_amenaza: Amenaza; localidad: string; orden: number; medida: Medida; justificacion: string
  criticos_antes: number; criticos_despues: number; personas_antes: number; personas_despues: number
  total_inmuebles: number; total_personas: number
}
export type GrupoNivel = { inmuebles: number; personas: number; menores_5: number; adultos_mayores: number; discapacidad: number }
export type Simulacion = { criticos_antes: number; criticos_despues: number; criticos_que_bajan: number; personas_antes: number; personas_despues: number; por_medida: Partial<Record<Medida, number>> }
export type ZonaGeo = { type: 'Feature'; properties: { id_zona: string; nivel_amenaza: 'alta' | 'media' | null; elemento: 'zona' | 'cauce' }; geometry: { type: string; coordinates: unknown } }
export type Datos = {
  inmuebles: Inmueble[]
  plan: ZonaPlan[]
  zonaPlan: Record<string, ZonaPlan>
  porNivel: Record<Nivel, GrupoNivel>
  simulacion: Simulacion
  alertasPorTipo: Record<string, number>
  zonasGeo: ZonaGeo[]
}

// El servidor envía los DECIMAL como texto ("42.30"): se pasan a número aquí.
const num = (v: unknown) => (v === null || v === undefined || v === '' ? 0 : Number(v))
const numONulo = (v: unknown) => (v === null || v === undefined || v === '' ? null : Number(v))

type Fila = Record<string, unknown>
const PAGINA = 200

async function todasLasPaginas(ruta: string): Promise<Fila[]> {
  const filas: Fila[] = []
  for (let page = 1; ; page++) {
    const r = await obtenerConMeta<Fila[], { total: number }>(`${ruta}?page=${page}&page_size=${PAGINA}`)
    filas.push(...r.data)
    if (!r.data.length || filas.length >= (r.meta?.total ?? 0)) return filas
  }
}

async function cargarDatos(): Promise<Datos> {
  const [mapa, riesgos, plan, simulacion, indicadores, alertas] = await Promise.all([
    api.get<{ features: { properties: Fila }[] }>('/mapa').then(r => r.data.features),
    todasLasPaginas('/riesgos'),
    obtener<Fila[]>('/plan'),
    obtener<{ totales: Fila }>('/plan/simulacion'),
    obtener<{ por_nivel: Fila[] }>('/indicadores'),
    todasLasPaginas('/alertas'),
  ])

  const zonas: ZonaPlan[] = plan.map(z => ({
    id_zona: String(z.id_zona), nombre_zona: String(z.nombre_zona), tipo_amenaza: z.tipo_amenaza as Amenaza, localidad: String(z.localidad),
    orden: num(z.orden), medida: z.medida as Medida, justificacion: String(z.justificacion),
    criticos_antes: num(z.criticos_antes), criticos_despues: num(z.criticos_despues),
    personas_antes: num(z.personas_antes), personas_despues: num(z.personas_despues),
    total_inmuebles: num(z.total_inmuebles), total_personas: num(z.total_personas),
  }))
  const zonaPlan = Object.fromEntries(zonas.map(z => [z.id_zona, z]))

  const riesgoPorId = new Map(riesgos.map(r => [String(r.id_inmueble), r]))
  const sinVisita = new Set(alertas.filter(a => a.tipo_alerta === 'construccion_sin_visita').map(a => String(a.id_inmueble)))
  const inmuebles: Inmueble[] = mapa
    .map(f => f.properties)
    .filter(p => p.elemento === 'inmueble' && riesgoPorId.has(String(p.id_inmueble)))
    .map(p => {
      const id = String(p.id_inmueble), r = riesgoPorId.get(id)!
      const vf = numONulo(r.vulnerabilidad_fisica), vs = numONulo(r.vulnerabilidad_social)
      return {
        id, lat: num(p.latitud), lng: num(p.longitud), z: String(p.id_zona), b: String(p.barrio), loc: String(p.localidad),
        t: p.tipo_amenaza as Amenaza, na: String(p.nivel_amenaza),
        p: num(r.puntaje), n: r.nivel as Nivel, pos: num(r.posicion),
        // El plan aprobado da una medida por zona (PLAN.md, sección 9, "Medidas del plan").
        m: zonaPlan[String(p.id_zona)]?.medida ?? null,
        per: num(p.num_personas), hog: num(p.num_hogares), men: num(p.menores_5), may: num(p.adultos_mayores), dis: num(p.personas_discapacidad),
        A: num(r.amenaza) / 100, VF: vf === null ? null : vf / 100, VS: vs === null ? null : vs / 100, E: num(r.exposicion),
        dir: String(p.direccion_aprox), nuevo: sinVisita.has(id), est: Boolean(r.incompleto), x: String(r.explicacion ?? ''),
      }
    })

  const vacio = (): GrupoNivel => ({ inmuebles: 0, personas: 0, menores_5: 0, adultos_mayores: 0, discapacidad: 0 })
  const porNivel: Record<Nivel, GrupoNivel> = { critico: vacio(), alto: vacio(), medio: vacio(), bajo: vacio() }
  for (const g of indicadores.por_nivel) {
    porNivel[g.nivel as Nivel] = {
      inmuebles: num(g.total_inmuebles), personas: num(g.total_personas), menores_5: num(g.menores_5),
      adultos_mayores: num(g.adultos_mayores), discapacidad: num(g.personas_discapacidad),
    }
  }

  const t = simulacion.totales
  const alertasPorTipo: Record<string, number> = {}
  for (const a of alertas) alertasPorTipo[String(a.tipo_alerta)] = (alertasPorTipo[String(a.tipo_alerta)] ?? 0) + 1

  return {
    inmuebles, plan: zonas, zonaPlan, porNivel, alertasPorTipo,
    simulacion: {
      criticos_antes: num(t.criticos_antes), criticos_despues: num(t.criticos_despues), criticos_que_bajan: num(t.criticos_que_bajan),
      personas_antes: num(t.personas_antes), personas_despues: num(t.personas_despues), por_medida: (t.por_medida ?? {}) as Simulacion['por_medida'],
    },
    zonasGeo: mapa.filter(f => f.properties.elemento === 'zona' || f.properties.elemento === 'cauce') as unknown as ZonaGeo[],
  }
}

// Una sola descarga, compartida por el panel y la campana de notificaciones.
// Se borra si falla o si la sesión vence, para pedirla de nuevo al volver a ingresar.
let pendiente: Promise<Datos> | null = null
const olvidar = () => { pendiente = null }
window.addEventListener(SESION_EXPIRADA, olvidar)

export function olvidarDatos() { olvidar() }

export type EstadoDatos = { datos: Datos | null; error: string | null }

export function useDatos(): EstadoDatos {
  const [estado, setEstado] = useState<EstadoDatos>({ datos: null, error: null })
  useEffect(() => {
    let vivo = true
    if (!pendiente) pendiente = cargarDatos()
    pendiente.then(
      datos => { if (vivo) setEstado({ datos, error: null }) },
      err => { console.error('No se pudieron cargar los datos del panel:', err); olvidar(); if (vivo) setEstado({ datos: null, error: 'No se pudieron cargar los datos del servidor. Revise que el servidor esté encendido y que el riesgo y el plan estén calculados.' }) },
    )
    return () => { vivo = false }
  }, [])
  return estado
}

export const TIPO: Record<Amenaza, string> = { inundacion: 'Inundación', deslizamiento: 'Deslizamiento', incendio_forestal: 'Incendio de cobertura vegetal' }
export const MED: Record<Medida, [string, string]> = {
  reubicar: ['Reubicar', 'Inmueble crítico con amenaza alta y casa en estado Malo, que la obra no saca de crítico: reubicación asistida (la exposición pasa a cero).'],
  mitigar: ['Mitigar', 'Obra según la amenaza (muro de contención o alcantarillado) y mejoramiento del estado estructural: saca al inmueble de crítico.'],
  vigilar: ['Vigilar', 'Ni mitigar ni reubicar bajan los críticos de la zona: visita, control de nuevas ocupaciones y monitoreo.'],
  comunicar: ['Comunicar', 'Zona sin inmuebles críticos: informar a las familias su nivel, la ruta de evacuación y los canales de alerta.'],
}
export const QUEHACER: Record<Amenaza, string[]> = {
  inundacion: ['Conozca la ruta de evacuación y el punto de encuentro de su barrio.', 'Mantenga documentos, medicinas y objetos de valor en un lugar alto.', 'Con lluvia fuerte aléjese del cauce y no cruce corrientes de agua.', 'Mantenga limpio el frente de su vivienda: sin basura que tape sumideros o caños.', 'En emergencia llame a la línea 123.'],
  deslizamiento: ['Revise grietas nuevas en pisos, paredes o el terreno y repórtelas.', 'No excave, corte ni sobrecargue la ladera; desvíe las aguas lluvias lejos del talud.', 'Si ve agua turbia, árboles inclinados o escucha ruidos del terreno, evacúe de inmediato.', 'Conozca la ruta de evacuación y el punto de encuentro.', 'En emergencia llame a la línea 123.'],
  incendio_forestal: ['No haga quemas ni arroje colillas o vidrios en lotes con vegetación.', 'Mantenga limpio el lote y el contorno de la vivienda de maleza seca.', 'Conozca la ruta de salida; evite zonas con humo.', 'Reporte focos de fuego de inmediato.', 'En emergencia llame a la línea 123 (Bomberos).'],
}
export const fmt = (n: number) => new Intl.NumberFormat('es-CO').format(n)
export const fmtPuntaje = (n: number) => new Intl.NumberFormat('es-CO', { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(n)
