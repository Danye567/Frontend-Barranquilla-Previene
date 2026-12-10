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
import { fieldNav } from '../../funcionario/nav'
import MisVisitas from '../../visitas/pages/MisVisitas'
import { useAuth } from '../../../shared/hooks/useAuth'
import { ETIQUETA_ROL } from '../../auth/services/auth.service'
import { Alertas, Indicadores } from '../components/InicioFuncionario'
import PlanPorZona from '../../planificacion/pages/PlanPorZona'

type IconName = 'home' | 'map' | 'upload' | 'visits' | 'plan' | 'chart' | 'alerts' | 'reports' | 'settings' | 'bell' | 'chevron' | 'arrow' | 'pin' | 'plus' | 'minus' | 'locate' | 'expand' | 'users' | 'warning' | 'check' | 'clipboard' | 'zap' | 'menu' | 'close' | 'login' | 'logout'
const icons: Record<IconName, LucideIcon> = { home: House, map: MapIcon, upload: FileUp, visits: HousePlus, plan: ShieldCheck, chart: ChartNoAxesColumn, alerts: Bell, reports: FileText, settings: Settings, bell: Bell, chevron: ChevronRight, arrow: ArrowRight, pin: MapPin, plus: Plus, minus: Minus, locate: LocateFixed, expand: Expand, users: UsersRound, warning: TriangleAlert, check: CheckCircle2, clipboard: ClipboardCheck, zap: Zap, menu: Menu, close: X, login: LogIn, logout: LogOut }
function Icon({ name, size = 18 }: { name: IconName; size?: number }) { const Glyph = icons[name]; return <Glyph aria-hidden="true" size={size} strokeWidth={1.9} /> }
const quick = [
  ['Mapa de Riesgos', 'Explore el mapa interactivo y consulte la información', 'map', '#mapa-detalle', 'panel-prevenir-hoy.png', 'foto'],
  ['Gestión de Visitas', 'Consulte los datos que requieren visita de verificación', 'clipboard', '', 'acceso-visitas.jpg', 'visitas'],
  ['Alertas Tempranas', 'Reciba notificaciones sobre zonas críticas', 'alerts', '#alertas-panel', 'acceso-alertas.jpg', 'alertas'],
  ['Planes de Prevención', 'Conozca las estrategias por zona', 'plan', '#plan-zona', 'acceso-planes.jpg', 'planes'],
] as const
const FUNC_TABS = funcionarioNav.filter(i => i.href !== '#inicio').map(i => i.href.slice(1)).concat(publicNav.map(i => i.href.slice(1)).filter(h => h !== 'alertas-lluvia' && h !== 'mapa-zonas' && h !== 'inicio'))
export default function Home() {
  const [sidebarOpen, setSidebarOpen] = useState(false); const { sesion, salir } = useAuth()
  const usuario = sesion
  const [activeHref, setActiveHref] = useState(() => window.location.hash || '#inicio')
  useEffect(() => {
    const syncActiveHref = () => setActiveHref(window.location.hash || '#inicio')
    window.addEventListener('hashchange', syncActiveHref)
    return () => window.removeEventListener('hashchange', syncActiveHref)
  }, [])
  const navItems = usuario?.rol === 'oficina' ? funcionarioNav : usuario?.rol === 'campo' ? fieldNav : publicNav
  const current = usuario?.rol === 'oficina'
    ? (FUNC_TABS.includes(activeHref.slice(1)) ? activeHref : '#mapa-detalle')
    : navItems.some(i => i.href === activeHref) || (!usuario && activeHref === '#barrios') ? activeHref : navItems[0].href
  return <div className="dashboard-shell">
    {sidebarOpen && <button className="sidebar-backdrop" aria-label="Cerrar menú" onClick={() => setSidebarOpen(false)} />}
    <aside className={`sidebar ${sidebarOpen ? 'sidebar-open' : ''}`} aria-label="Navegación institucional">
      <a className="sidebar-brand" href="#inicio"><img className="sidebar-emblem" src="/images/emblema-barranquilla.webp" alt="Alcaldía de Barranquilla" /><span className="sidebar-brand-copy"><strong>BARRANQUILLA PREVIENE</strong></span></a>
      <button className="sidebar-close" onClick={() => setSidebarOpen(false)} aria-label="Cerrar menú"><Icon name="close" /></button>
      <nav aria-label="Menú principal">{navItems.map(item => <a key={item.href} href={item.href} className={`nav-link ${current === item.href ? 'active' : ''}`} onClick={() => { setActiveHref(item.href); setSidebarOpen(false) }}><Icon name={item.icon} size={20} /><span>{item.label}</span></a>)}</nav>
      <div className="sidebar-footer"><img src="/images/barranquilla-es-vida.webp" alt="Barranquilla es vida: puente iluminado junto al río Magdalena" /></div>
    </aside>
    <div className="dashboard-main">
      <header className="topbar"><button className="menu-toggle" aria-label="Abrir menú" onClick={() => setSidebarOpen(true)}><Icon name="menu" /></button>
        <a className="topbar-brand" href="#inicio"><img className="topbar-logo" src="/images/barranquilla-previene-logo.svg" alt="Barranquilla previene" /><span className="brand-divider" /><span className="brand-tagline">Gestión del Riesgo para una ciudad más segura</span></a>
        <div className="topbar-actions">{usuario?.rol === 'oficina' && <Suspense fallback={null}><Notificaciones /></Suspense>}{usuario ? <><button type="button" className="user-profile" popoverTarget="menu-usuario" aria-label={`Menú de ${usuario.nombre}`}><img src="/images/avatar.svg" alt="" /><span><strong>{usuario.nombre}</strong><small>{ETIQUETA_ROL[usuario.rol]}</small></span><Icon name="chevron" size={14} /></button><div id="menu-usuario" popover="auto" className="user-menu"><p><strong>{usuario.nombre}</strong><small>{ETIQUETA_ROL[usuario.rol]}</small></p><button type="button" onClick={() => { void salir().finally(() => { window.location.hash = '' }) }}><Icon name="logout" size={16} />Salir</button></div></> : <Link className="login-button" to="/login" aria-label="Iniciar sesión para funcionarios" title="Iniciar sesión para funcionarios"><Icon name="login" size={14} /><span>Iniciar sesión</span></Link>}</div>
      </header>
      <main id="inicio" className="dashboard-content">
        <h1 className="visually-hidden">Barranquilla Previene: gestión del riesgo para una ciudad más segura</h1>
        {usuario?.rol === 'campo' ? <MisVisitas /> : usuario && current === '#plan-zona' ? <PlanPorZona /> : usuario && FUNC_TABS.includes(current.slice(1)) ? <Suspense fallback={<p role="status">Cargando panel…</p>}><FuncionarioPanel tab={current.slice(1)} /></Suspense> : usuario?.rol === 'oficina' ? <>
        <section className="overview-grid" aria-label="Resumen operativo y métricas principales">
          <Banner href="#mapa-detalle" etiqueta="Explorar el mapa de riesgos" />
          <Indicadores />
        </section>
        <section className="quick-section"><div className="section-heading"><h2><Icon name="zap" size={17} />Accesos rápidos</h2></div><div className="quick-grid">{quick.map(([title, description, icon, href, imagen, tipo]) => <a href={href || undefined} className={`quick-card quick-${tipo}`} key={title}><img src={`/images/${imagen}`} alt="" /><span className="quick-wash" /><span className="quick-card-content"><span className="quick-icon"><Icon name={icon} size={20} /></span><strong>{title}</strong><small>{description}</small></span><span className="quick-arrow"><Icon name="arrow" size={15} /></span></a>)}</div></section>
        <section className="lower-grid" aria-label="Monitoreo territorial"><Alertas /></section>
        <Mapa3D />
        </> : <PublicoPanel tab={current.slice(1)} />}
      </main>
      <footer className="dashboard-footer"><span>Todos los derechos reservados © Alcaldía de Barranquilla - 2026</span></footer>
    </div>
  </div>
}
