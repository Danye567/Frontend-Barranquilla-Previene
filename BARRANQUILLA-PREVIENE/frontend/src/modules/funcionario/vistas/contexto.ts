import { NIVS } from '../../publico/niveles'
import type { Nivel } from '../../publico/niveles'
import type { Datos, Inmueble } from '../datos'

// Filtros y estado que comparten "Mapa y detalle" y "Lista priorizada".
export type Filtros = { loc: string; barrio: string; zona: string; tipo: string; medida: string; q: string; foco: string[]; reinicio: number; niv: Nivel[] }
export const LIMPIO: Filtros = { loc: '', barrio: '', zona: '', tipo: '', medida: '', q: '', foco: [], reinicio: 0, niv: [...NIVS] }
export const sinTildes = (t: string) => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
export const irA = (hash: string) => { window.location.hash = hash }

export type Ctx = { d: Datos; f: Filtros; setF: (f: Filtros) => void; lista: Inmueble[]; sel: string | null; setSel: (id: string | null) => void; ficha: (id: string) => void }
