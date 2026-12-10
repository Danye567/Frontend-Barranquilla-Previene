import { useCallback, useEffect, useRef, useState } from 'react'
import { useRefresco } from '../../shared/hooks/useRefresco'
import { api } from '../../services/api'

// Datos de la vista pública: solo totales por zona y por barrio (R8). Salen de
// GET /api/publico/zonas y GET /api/publico/barrios, que no piden ingresar.

export type Amenaza = 'inundacion' | 'deslizamiento' | 'incendio_forestal'
export type MedidaZona = 'reubicar' | 'mitigar' | 'vigilar' | 'comunicar'
export type Zona = {
  id_zona: string; nombre_zona: string; tipo_amenaza: Amenaza; localidad: string; barrios: string
  total_inmuebles: number; total_personas: number; total_criticos: number; total_altos: number
  pct_alto_o_critico: number; orden: number | null; medida: MedidaZona | null
}
// total_alto_o_critico es null cuando es menor que el mínimo público (5): se muestra "menos de 5".
export type Barrio = { barrio: string; localidad: string; zonas: string[]; total_inmuebles: number; total_alto_o_critico: number | null; pct_alto_o_critico: number | null }
export type FeatureZona = { type: 'Feature'; properties: Record<string, unknown> & { id_zona: string; nivel_amenaza?: 'alta' | 'media' | null; elemento: 'zona' | 'cauce' }; geometry: { type: string; coordinates: unknown } }
export type DatosPublicos = { zonas: Zona[]; barrios: Barrio[]; features: FeatureZona[]; minimo: number }

async function cargar(): Promise<DatosPublicos> {
  const [geo, barrios] = await Promise.all([
    api.get<{ features: FeatureZona[] }>('/publico/zonas').then(r => r.data.features),
    api.get<{ data: Barrio[]; meta: { minimo_publico: number } }>('/publico/barrios').then(r => r.data),
  ])
  // Cada zona tiene un polígono de amenaza alta y otro de media: la tabla muestra una fila por zona.
  const porId = new Map<string, Zona>()
  for (const f of geo) {
    const p = f.properties
    if (p.elemento !== 'zona' || porId.has(p.id_zona)) continue
    const total = Number(p.total_inmuebles), altos = Number(p.total_criticos) + Number(p.total_altos)
    porId.set(p.id_zona, {
      id_zona: p.id_zona, nombre_zona: String(p.nombre_zona), tipo_amenaza: p.tipo_amenaza as Amenaza, localidad: String(p.localidad), barrios: String(p.barrios ?? ''),
      total_inmuebles: total, total_personas: Number(p.total_personas), total_criticos: Number(p.total_criticos), total_altos: Number(p.total_altos),
      pct_alto_o_critico: total ? Math.round(1000 * altos / total) / 10 : 0,
      orden: p.orden === null || p.orden === undefined ? null : Number(p.orden), medida: (p.medida ?? null) as MedidaZona | null,
    })
  }
  const zonas = [...porId.values()].sort((a, b) => (a.orden ?? 99) - (b.orden ?? 99) || a.id_zona.localeCompare(b.id_zona))
  return { zonas, barrios: barrios.data, features: geo, minimo: barrios.meta.minimo_publico }
}

let pendiente: Promise<DatosPublicos> | null = null
let pedidoEn = 0

function pedirDatos() {
  if (!pendiente || Date.now() - pedidoEn > 5000) { pendiente = cargar(); pedidoEn = Date.now() }
  return pendiente
}

export function usePublico(): { datos: DatosPublicos | null; error: boolean } {
  const [estado, setEstado] = useState<{ datos: DatosPublicos | null; error: boolean }>({ datos: null, error: false })
  const vivo = useRef(true)
  const actualizar = useCallback(() => {
    pedirDatos().then(
      d => { if (vivo.current) setEstado(antes => antes.datos && JSON.stringify(antes.datos) === JSON.stringify(d) ? antes : { datos: d, error: false }) },
      () => { pendiente = null; if (vivo.current) setEstado(antes => antes.datos ? antes : { datos: null, error: true }) },
    )
  }, [])
  useEffect(() => {
    vivo.current = true
    actualizar()
    return () => { vivo.current = false }
  }, [actualizar])
  useRefresco(actualizar)
  return estado
}
