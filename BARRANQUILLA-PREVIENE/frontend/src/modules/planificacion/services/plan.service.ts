import { enviar, obtener, obtenerConMeta } from '../../../services/api'
import type { PlanMeta, PlanZona, Simulacion, TotalesPlan } from '../types/plan.types'

// GET /api/plan: el plan guardado, ya ordenado por "orden".
export const obtenerPlan = () => obtenerConMeta<PlanZona[], PlanMeta>('/plan')

// GET /api/plan/simulacion: críticos y personas antes y después, con los datos de hoy.
export const obtenerSimulacion = () => obtener<Simulacion>('/plan/simulacion')

// POST /api/plan/generar: calcula el plan y lo guarda en plan_zonas.
export const generarPlan = () => enviar<TotalesPlan>('/plan/generar')
