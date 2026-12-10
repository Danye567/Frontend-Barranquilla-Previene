import { Suspense, lazy, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Bell, ChartNoAxesColumn, CheckCircle2, ChevronRight, ClipboardCheck, Expand, FileText, FileUp, House, HousePlus, LocateFixed, LogIn, LogOut, Map as MapIcon, MapPin, Menu, Minus, Plus, Settings, ShieldCheck, TriangleAlert, UsersRound, X, Zap, type LucideIcon } from 'lucide-react'
import '../../../dashboard.css'
import PublicoPanel from '../../publico/PublicoPanel'
import Mapa3D from '../../mapa3d/Mapa3D'
import Banner from '../../publico/Banner'
import { publicNav } from '../../publico/nav'
const Notificaciones = lazy(() => import('../../funcionario/Notificaciones'))
const FuncionarioPanel = lazy(() => import('../../funcionario/FuncionarioPanel'))
import { funcionarioNav } from '../../funcionario/nav'
import { useAuth } from '../../../shared/hooks/useAuth'
import { ETIQUETA_ROL, leerSesion } from '../../auth/services/auth.service'
import PlanPorZona from '../../planificacion/pages/PlanPorZona'

type IconName = 'home' | 'map' | 'upload' | 'visits' | 'plan' | 'chart' | 'alerts' | 'reports' | 'settings' | 'bell' | 'chevron' | 'arrow' | 'pin' | 'plus' | 'minus' | 'locate' | 'expand' | 'users' | 'warning' | 'check' | 'clipboard' | 'zap' | 'menu' | 'close' | 'login' | 'logout'
const icons: Record<IconName, LucideIcon> = { home: House, map: MapIcon, upload: FileUp, visits: HousePlus, plan: ShieldCheck, chart: ChartNoAxesColumn, alerts: Bell, reports: FileText, settings: Settings, bell: Bell, chevron: ChevronRight, arrow: ArrowRight, pin: MapPin, plus: Plus, minus: Minus, locate: LocateFixed, expand: Expand, users: UsersRound, warning: TriangleAlert, check: CheckCircle2, clipboard: ClipboardCheck, zap: Zap, menu: Menu, close: X, login: LogIn, logout: LogOut }
function Icon({ name, size = 18 }: { name: IconName; size?: number }) { const Glyph = icons[name]; return <Glyph aria-hidden="true" size={size} strokeWidth={1.9} /> }
const indicators = [
  { value: '1.245', text: 'Viviendas en riesgo crítico', icon: 'home' as const, color: 'red' }, { value: '4.820', text: 'Personas en riesgo alto', icon: 'users' as const, color: 'orange' },
  { value: '41', text: 'Construcciones sin visita técnica', icon: 'warning' as const, color: 'blue' }, { value: '98%', text: 'Avance del plan de prevención', icon: 'check' as const, color: 'green' },
]
const quick = [
  ['Mapa de Riesgos', 'Explore el mapa interactivo y consulte la información', 'map', '#mapa-detalle'], ['Gestión de Visitas', 'Registre y actualice visitas domiciliarias', 'clipboard', '#visitas-panel'],
  ['Alertas Tempranas', 'Reciba notificaciones sobre zonas críticas', 'alerts', '#alertas-panel'], ['Planes de Prevención', 'Conozca las estrategias por zona', 'plan', '#plan-prevencion'],
] as const
const alerts = [
  ['Zona Sur Oriente: 12 viviendas en riesgo crítico', 'Riesgo Crítico', 'Hace 1 h', 'red'], ['Barrio El Bosque: riesgo alto por lluvias', 'Riesgo Alto', 'Hace 2 h', 'orange'],
  ['41 construcciones sin visita técnica', 'Prioridad Media', 'Hace 3 h', 'blue'], ['Plan de prevención actualizado', 'Informativo', 'Hace 1 día', 'green'],
]
const visits = [
  ['María López', 'Barrio La Manga', 'Completada', 'Hoy, 10:24 a. m.', 'green'], ['Carlos Gómez', 'Barrio Abajo', 'En proceso', 'Hoy, 09:15 a. m.', 'blue'], ['Ana Torres', 'Barrio Las Flores', 'Pendiente', 'Hoy, 08:47 a. m.', 'yellow'],
]
const FUNC_TABS = funcionarioNav.filter(i => i.href !== '#inicio').map(i => i.href.slice(1)).concat(publicNav.map(i => i.href.slice(1)).filter(h => h !== 'alertas-lluvia' && h !== 'mapa-zonas' && h !== 'inicio'))
export default function Home() {
  const [sidebarOpen, setSidebarOpen] = useState(false); const { sesion, salir } = useAuth()
  // El panel de oficina solo se muestra al rol oficina; el servidor también lo exige en cada ruta.
  const usuario = sesion?.rol === 'oficina' ? sesion : null
  const [activeHref, setActiveHref] = useState(() => window.location.hash || (leerSesion()?.rol === 'oficina' ? '#mapa-detalle' : '#inicio'))
  useEffect(() => {
    const syncActiveHref = () => setActiveHref(window.location.hash || '#inicio')
    window.addEventListener('hashchange', syncActiveHref)
    return () => window.removeEventListener('hashchange', syncActiveHref)
  }, [])
  const current = usuario || publicNav.some(i => i.href === activeHref) ? activeHref : publicNav[0].href
  return <div className="dashboard-shell">
    {sidebarOpen && <button className="sidebar-backdrop" aria-label="Cerrar menú" onClick={() => setSidebarOpen(false)} />}
    <aside className={`sidebar ${sidebarOpen ? 'sidebar-open' : ''}`} aria-label="Navegación institucional">
      <a className="sidebar-brand" href="#inicio"><img className="sidebar-emblem" src="/images/emblema-barranquilla.webp" alt="Alcaldía de Barranquilla" /><span className="sidebar-brand-copy"><strong>BARRANQUILLA PREVIENE</strong></span></a>
      <button className="sidebar-close" onClick={() => setSidebarOpen(false)} aria-label="Cerrar menú"><Icon name="close" /></button>
      <nav aria-label="Menú principal">{(usuario ? funcionarioNav : publicNav).map(item => <a key={item.href} href={item.href} className={`nav-link ${current === item.href ? 'active' : ''}`} onClick={() => { setActiveHref(item.href); setSidebarOpen(false) }}><Icon name={item.icon} size={20} /><span>{item.label}</span></a>)}</nav>
      <div className="sidebar-footer"><img src="/images/barranquilla-es-vida.webp" alt="Barranquilla es vida: puente iluminado junto al río Magdalena" /></div>
    </aside>
    <div className="dashboard-main">
      <header className="topbar"><button className="menu-toggle" aria-label="Abrir menú" onClick={() => setSidebarOpen(true)}><Icon name="menu" /></button>
        <a className="topbar-brand" href="#inicio"><img className="topbar-logo" src="/images/barranquilla-previene-logo.svg" alt="Barranquilla previene" /><span className="brand-divider" /><span className="brand-tagline">Gestión del Riesgo para una ciudad más segura</span></a>
        <div className="topbar-actions">{usuario && <Suspense fallback={null}><Notificaciones /></Suspense>}{usuario ? <><div className="user-profile"><img src="/images/avatar.svg" alt="" /><span><strong>{usuario.nombre}</strong><small>{ETIQUETA_ROL[usuario.rol]}</small></span></div><button type="button" className="logout-button" aria-label="Cerrar sesión" title="Cerrar sesión" onClick={() => { void salir().finally(() => { window.location.hash = '' }) }}><Icon name="logout" size={14} /><span>Salir</span></button></> : <Link className="login-button" to="/login" aria-label="Iniciar sesión para funcionarios" title="Iniciar sesión para funcionarios"><Icon name="login" size={14} /><span>Iniciar sesión</span></Link>}</div>
      </header>
      <main id="inicio" className="dashboard-content">
        <h1 className="visually-hidden">Barranquilla Previene: gestión del riesgo para una ciudad más segura</h1>
        {usuario && current === '#plan-zona' ? <PlanPorZona /> : usuario && FUNC_TABS.includes(current.slice(1)) ? <Suspense fallback={<p role="status">Cargando panel…</p>}><FuncionarioPanel tab={current.slice(1)} /></Suspense> : usuario ? <>
        <section className="overview-grid" aria-label="Resumen operativo y métricas principales">
          <Banner href="#mapa-detalle" etiqueta="Explorar el mapa de riesgos" />
          <div className="indicator-list" id="indicadores">{indicators.map(item => <a key={item.value} href="#alertas-panel" className="indicator-card"><span className={`indicator-icon ${item.color}`}><Icon name={item.icon} size={20} /></span><span className="indicator-copy"><strong className={item.color}>{item.value}</strong><small>{item.text}</small></span><Icon name="chevron" size={16} /></a>)}</div>
        </section>
        <section className="quick-section"><div className="section-heading"><h2><Icon name="zap" size={17} />Accesos rápidos</h2><small>* Cifras demostrativas de referencia operativa</small></div><div className="quick-grid">{quick.map(([title, description, icon, href]) => <a href={href} className="quick-card" key={title}><img src="/images/barranquilla.svg" alt="" /><span className="quick-wash" /><span className="quick-card-content"><span className="quick-icon"><Icon name={icon} size={19} /></span><strong>{title}</strong><small>{description}</small></span><span className="quick-arrow"><Icon name="arrow" size={15} /></span></a>)}</div></section>
        <section className="lower-grid" aria-label="Monitoreo territorial y operación diaria">

          <article className="panel" id="alertas-panel"><header className="panel-heading"><h2><Icon name="warning" size={17} />Alertas Recientes</h2><a href="#alertas-panel">Ver todas <Icon name="arrow" size={13} /></a></header><ul className="activity-list">{alerts.map(([text, priority, time, color]) => <li key={text}><i className={`priority-dot ${color}`} /><div className="activity-copy"><p>{text}</p><span className={`status-pill ${color}`}>{priority}</span></div><time>{time}</time></li>)}</ul></article>
          <article className="panel" id="visitas-panel"><header className="panel-heading"><h2><Icon name="users" size={17} />Últimas Visitas</h2><a href="#visitas-panel">Ver historial <Icon name="arrow" size={13} /></a></header><ul className="visit-list">{visits.map(([name, place, status, time, color]) => <li key={name}><img src="/images/avatar.svg" alt="" /><div className="visit-copy"><strong>{name}</strong><small>{place}</small></div><div className="visit-meta"><span className={`status-pill ${color}`}>{status}</span><time>{time}</time></div></li>)}</ul></article>
        </section>
        <Mapa3D />
        </> : <PublicoPanel tab={current.slice(1)} />}
      </main>
      <footer className="dashboard-footer"><span>Todos los derechos reservados © Alcaldía de Barranquilla - 2026</span></footer>
    </div>
  </div>
}
