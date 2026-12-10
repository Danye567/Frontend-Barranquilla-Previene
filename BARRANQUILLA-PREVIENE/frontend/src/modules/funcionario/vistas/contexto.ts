import { NIVS } from '../../publico/niveles'
import type { Nivel } from '../../publico/niveles'
import type { Datos, Inmueble } from '../datos'

// Filtros y estado que comparten "Mapa y detalle" y "Lista priorizada".
export type Filtros = { loc: string; barrio: string; zona: string; tipo: string; medida: string; q: string; foco: string[]; reinicio: number; niv: Nivel[]; auto: boolean }
export const LIMPIO: Filtros = { loc: '', barrio: '', zona: '', tipo: '', medida: '', q: '', foco: [], reinicio: 0, niv: [...NIVS], auto: false }
export const sinTildes = (t: string) => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
// Si el inmueble pasa los filtros, sin contar el texto del buscador.
export const cumple = (i: Inmueble, f: Filtros) => f.niv.includes(i.n) && (!f.loc || i.loc === f.loc) && (!f.barrio || i.b === f.barrio) && (!f.zona || i.z === f.zona) && (!f.tipo || i.t === f.tipo) && (!f.medida || i.m === f.medida)
export const irA = (hash: string) => { window.location.hash = hash }

export type Ctx = { d: Datos; f: Filtros; setF: (f: Filtros) => void; lista: Inmueble[]; sel: string | null; setSel: (id: string | null) => void; ficha: (id: string) => void }
