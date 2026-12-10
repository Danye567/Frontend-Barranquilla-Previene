import { useEffect, useMemo, useState } from 'react'
import PublicoPanel from '../publico/PublicoPanel'
import { useDatos } from './datos'
import { LIMPIO, sinTildes } from './vistas/contexto'
import type { Ctx, Filtros } from './vistas/contexto'
import VistaMapa from './vistas/MapaDetalle'
import VistaLista from './vistas/ListaPriorizada'
import VistaIndicadores from './vistas/Indicadores'
import VistaAlertas from '../alertas/AlertasLluvia'
import VistaModelo from './vistas/ModeloCalidad'
import Ficha from './vistas/Ficha'
import './funcionario.css'

// Decide qué ventana mostrar. Cada ventana vive en su propio archivo dentro de vistas/
// (el reparto por integrante está en PLAN.md, sección 5).
const PUBLICAS = ['barrios', 'que-hacer']

export default function FuncionarioPanel({ tab }: { tab: string }) {
  const { datos: d, error } = useDatos()
  const [f, setF] = useState<Filtros>(LIMPIO)
  const [sel, setSel] = useState<string | null>(null)
  const [fichaId, setFichaId] = useState<string | null>(null)
  // Búsqueda por código, dirección o barrio, sin distinguir mayúsculas ni tildes.
  const lista = useMemo(() => {
    // Un nombre completo de barrio filtra solo ese; mientras se escribe, todos los que coincidan.
    const barrio = sinTildes(f.barrio.trim())
    const exacto = (d?.inmuebles ?? []).some(i => sinTildes(i.b) === barrio)
    return (d?.inmuebles ?? []).filter(i => (!f.q || sinTildes(`${i.id} ${i.dir} ${i.b}`).includes(sinTildes(f.q.trim()))) && f.niv.includes(i.n) && (!f.loc || i.loc === f.loc) && (!barrio || (exacto ? sinTildes(i.b) === barrio : sinTildes(i.b).includes(barrio))) && (!f.zona || i.z === f.zona) && (!f.tipo || i.t === f.tipo) && (!f.medida || i.m === f.medida))
  }, [d, f])
  useEffect(() => { window.scrollTo(0, 0) }, [tab])
  // "Limpiar filtros" también cierra el detalle del inmueble elegido.
  useEffect(() => { setSel(null) }, [f.reinicio])
  if (PUBLICAS.includes(tab)) return <PublicoPanel tab={tab} />
  if (tab === 'alertas-envio') return <div className="pub-panel fn-panel"><VistaAlertas /></div>
  if (error) return <div className="pub-panel fn-panel"><div className="pub-card" role="alert"><p>{error}</p></div></div>
  if (!d) return <div className="pub-panel fn-panel"><p role="status">Cargando datos del servidor…</p></div>
  const ctx: Ctx = { d, f, setF, lista, sel, setSel, ficha: setFichaId }
  const ficha = fichaId ? d.inmuebles.find(i => i.id === fichaId) : undefined
  return <div className="pub-panel fn-panel">
    {tab === 'lista-priorizada' ? <VistaLista {...ctx} /> : tab === 'indicadores-metas' ? <VistaIndicadores d={d} />
      : tab === 'modelo-calidad' ? <VistaModelo d={d} /> : <VistaMapa {...ctx} />}
    {ficha && <Ficha d={d} i={ficha} onCerrar={() => setFichaId(null)} />}
  </div>
}
