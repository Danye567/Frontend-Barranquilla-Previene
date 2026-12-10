import { useEffect, useMemo, useState } from 'react'
import PublicoPanel from '../publico/PublicoPanel'
import { useDatos } from './datos'
import { cumple, LIMPIO, sinTildes } from './vistas/contexto'
import type { Ctx, Filtros } from './vistas/contexto'
import VistaMapa from './vistas/MapaDetalle'
import VistaLista from './vistas/ListaPriorizada'
import VistaIndicadores from './vistas/Indicadores'
import VistaAlertas from '../alertas/AlertasLluvia'
import VistaModelo from './vistas/ModeloCalidad'
import Ficha from './vistas/Ficha'
import CentroComunitario from './vistas/CentroComunitario'
import './funcionario.css'

// Decide qué ventana mostrar. Cada ventana vive en su propio archivo dentro de vistas/
// (el reparto por integrante está en PLAN.md, sección 5).
const PUBLICAS = ['barrios', 'que-hacer']

export default function FuncionarioPanel({ tab }: { tab: string }) {
  const { datos: d, error } = useDatos()
  const [f, setF] = useState<Filtros>(LIMPIO)
  const [sel, setSel] = useState<string | null>(null)
  const [fichaId, setFichaId] = useState<string | null>(null)
  const actualizarFiltros = (siguiente: Filtros) => {
    if (siguiente.reinicio !== f.reinicio) setSel(null)
    setF(siguiente)
  }
  // Búsqueda por código, dirección o barrio, sin distinguir mayúsculas ni tildes.
  const lista = useMemo(() => (d?.inmuebles ?? []).filter(i => (!f.q || sinTildes(`${i.id} ${i.dir} ${i.b}`).includes(sinTildes(f.q.trim()))) && cumple(i, f)), [d, f])
  useEffect(() => { window.scrollTo(0, 0) }, [tab])
  if (PUBLICAS.includes(tab)) return <PublicoPanel tab={tab} />
  if (tab === 'alertas-envio') return <div className="pub-panel fn-panel"><VistaAlertas /></div>
  if (error) return <div className="pub-panel fn-panel"><div className="pub-card" role="alert"><p>{error}</p></div></div>
  if (!d) return <div className="pub-panel fn-panel"><p role="status">Cargando datos del servidor…</p></div>
  if (tab === 'centro-comunitario') return <div className="pub-panel fn-panel"><CentroComunitario d={d} /></div>
  const ctx: Ctx = { d, f, setF: actualizarFiltros, lista, sel, setSel, ficha: setFichaId }
  const ficha = fichaId ? d.inmuebles.find(i => i.id === fichaId) : undefined
  return <div className="pub-panel fn-panel">
    {tab === 'lista-priorizada' ? <VistaLista {...ctx} /> : tab === 'indicadores-metas' ? <VistaIndicadores d={d} />
      : tab === 'modelo-calidad' ? <VistaModelo d={d} /> : <VistaMapa {...ctx} />}
    {ficha && <Ficha d={d} i={ficha} onCerrar={() => setFichaId(null)} />}
  </div>
}
