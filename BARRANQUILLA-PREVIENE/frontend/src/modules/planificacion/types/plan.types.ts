// Nombres de la sección 10 de PLAN.md ("Plan por zona").
export type Medida = 'mitigar' | 'reubicar' | 'vigilar' | 'comunicar'
export type TipoAmenaza = 'inundacion' | 'deslizamiento' | 'incendio_forestal'

// Cada fila de GET /api/plan. total_inmuebles y total_personas son los totales de la zona;
// lo que cubre la medida es criticos_antes − criticos_despues y personas_antes − personas_despues.
export interface PlanZona {
  id_zona: string
  nombre_zona: string
  tipo_amenaza: TipoAmenaza
  localidad: string
  orden: number
  medida: Medida
  justificacion: string
  total_inmuebles: number
  total_personas: number
  criticos_antes: number
  criticos_despues: number
  personas_antes: number
  personas_despues: number
  calculado_en: string
}

export interface PlanMeta {
  plan_generado: boolean
  reglas_aprobadas: boolean
}

// Totales de GET /api/plan/simulacion y de POST /api/plan/generar.
export interface TotalesPlan {
  total_zonas: number
  por_medida: Partial<Record<Medida, number>>
  criticos_antes: number
  criticos_despues: number
  criticos_que_bajan: number
  personas_antes: number
  personas_despues: number
}

export interface Simulacion {
  zonas: Pick<PlanZona, 'id_zona' | 'orden' | 'medida' | 'justificacion' | 'criticos_antes' | 'criticos_despues' | 'personas_antes' | 'personas_despues'>[]
  totales: TotalesPlan
}
