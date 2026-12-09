import raw from './data/funcionario.json'
import type { Nivel } from '../publico/niveles'

export type Amenaza = 'inundacion' | 'deslizamiento' | 'incendio_forestal'
export type Medida = 'reubicar' | 'mitigar' | 'vigilar' | 'comunicar'
export type Explicacion = { variable: string; etiqueta: string; detalle: string; puntos: number }
export type Inmueble = {
  id: string; lat: number; lng: number; z: string; b: string; loc: string; t: Amenaza; na: string; p: number; n: Nivel; pos: number; m: Medida
  pp: number; np: Nivel; c: number; per: number; hog: number; men: number; may: number; dis: number
  A: number; VF: number; VS: number; E: number; dir: string; nuevo: boolean; est: boolean; mej: boolean; x: Explicacion[]
}
export type ZonaPlan = {
  id_zona: string; nombre_zona: string; tipo_amenaza: Amenaza; localidad: string; barrios: string; inmuebles: number; personas: number
  criticos: number; altos: number; vulnerables_crit_alto: number; criticos_bajan: number; costo_plan_cop: number
  costo_todo_reubicar_cop: number; costo_todo_mitigar_cop: number; orden_intervencion: number; fase: string
  medida_principal: string; desglose_medidas: string; regla_justificacion: string
}
type Grupo = Record<Nivel, number>
export type Kpi = {
  por_nivel_inmuebles: Grupo; por_nivel_personas: Grupo; por_nivel_post_inmuebles: Grupo; por_nivel_post_personas: Grupo
  criticos_personas: number; criticos_menores5: number; criticos_mayores: number; criticos_discapacidad: number
  criticos_bajan: number; personas_bajan: number; menores5_bajan: number; mayores_bajan: number; discap_bajan: number
  criticos_bajan_conservador: number; costo_plan_cop: number; costo_todo_reubicar_cop: number; costo_todo_mitigar_cop: number
  criticos_bajan_todo_reubicar: number; criticos_bajan_todo_mitigar: number
  por_fase: { fase: string; zonas: string[]; criticos_bajan_acum: number; personas_bajan_acum: number; costo_acum_cop: number }[]
}
export type Resumen = { id_zona: string; estacion: string; umbral_mm_h: number; horas_sobre_umbral: number; max_mm_h: number; primera_alerta: string | null }
export type Notif = { canales: Record<string, number>; enviables: number; excluidos: number }
type Pesos = Record<string, Record<string, number>>
export type Modelo = {
  W_AMENAZA: Pesos; W_VF: Pesos; W_VS: Record<string, number>; W_V: { vf: number; vs: number }; REF_RAW: number
  CORTES: Record<string, number>; EFECTO: Record<string, { a_mult: number; obra: string }>; VF_MULT: number; COSTO_REUBICACION: number; COSTO_MEJORAMIENTO: number
}
export type Calidad = Record<string, number | string[]> & { ids_coordenadas_invertidas: string[] }
export type Datos = { inmuebles: Inmueble[]; plan: ZonaPlan[]; kpi: Kpi; calidad: Calidad; alertas: { resumen: Resumen[] }; notif: Record<string, Notif>; modelo: Modelo }

export const DATA = raw as unknown as Datos
export const INMUEBLES = DATA.inmuebles
export const ZONA_PLAN: Record<string, ZonaPlan> = Object.fromEntries(DATA.plan.map(z => [z.id_zona, z]))

export const TIPO: Record<Amenaza, string> = { inundacion: 'Inundación', deslizamiento: 'Deslizamiento', incendio_forestal: 'Incendio de cobertura vegetal' }
export const MED: Record<Medida, [string, string]> = {
  reubicar: ['Reubicar', 'Amenaza ≥ 0,75 y vulnerabilidad física ≥ 0,60: no es mitigable a un costo razonable. Reubicación asistida (la exposición pasa a cero).'],
  mitigar: ['Mitigar', 'Riesgo crítico/alto que sí es mitigable: obra de reducción de amenaza y, si la vulnerabilidad física ≥ 0,50, mejoramiento estructural.'],
  vigilar: ['Vigilar y controlar ocupación', 'Riesgo medio, lote sin habitantes o construcción nueva (2026) sin visita técnica: visita, control de nuevas ocupaciones y monitoreo.'],
  comunicar: ['Comunicar', 'Riesgo bajo: informar a las familias su nivel, la ruta de evacuación y los canales de alerta.'],
}
export const QUEHACER: Record<Amenaza, string[]> = {
  inundacion: ['Conozca la ruta de evacuación y el punto de encuentro de su barrio.', 'Mantenga documentos, medicinas y objetos de valor en un lugar alto.', 'Con lluvia fuerte aléjese del cauce y no cruce corrientes de agua.', 'Mantenga limpio el frente de su vivienda: sin basura que tape sumideros o caños.', 'En emergencia llame a la línea 123.'],
  deslizamiento: ['Revise grietas nuevas en pisos, paredes o el terreno y repórtelas.', 'No excave, corte ni sobrecargue la ladera; desvíe las aguas lluvias lejos del talud.', 'Si ve agua turbia, árboles inclinados o escucha ruidos del terreno, evacúe de inmediato.', 'Conozca la ruta de evacuación y el punto de encuentro.', 'En emergencia llame a la línea 123.'],
  incendio_forestal: ['No haga quemas ni arroje colillas o vidrios en lotes con vegetación.', 'Mantenga limpio el lote y el contorno de la vivienda de maleza seca.', 'Conozca la ruta de salida; evite zonas con humo.', 'Reporte focos de fuego de inmediato.', 'En emergencia llame a la línea 123 (Bomberos).'],
}
export const fmt = (n: number) => new Intl.NumberFormat('es-CO').format(n)
export const cop = (n: number) => '$' + fmt(Math.round(n / 1e6)) + ' M'
