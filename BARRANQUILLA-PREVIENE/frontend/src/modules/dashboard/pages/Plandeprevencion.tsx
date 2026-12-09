import { useMemo, useState } from "react";

/* ───────────────────────── Tipos ───────────────────────── */

type Localidad =
    | "Sur Occidente"
    | "Sur Oriente"
    | "Riomar"
    | "Norte-Centro Histórico"
    | "Metropolitana";

type TipoAmenaza = "inundacion" | "deslizamiento" | "incendio_forestal";
type Medida = "mitigar" | "reubicar" | "vigilar" | "comunicar";

type FiltroLocalidad = Localidad | "todas";
type FiltroAmenaza = TipoAmenaza | "todas";
type FiltroMedida = Medida | "todas";

interface Antes_Despues {
    antes: number;
    despues: number;
}

interface PlanZona {
    orden: number;
    zona: string;
    codigo: string;
    localidad: Localidad;
    amenaza: TipoAmenaza;
    medida: Medida;
    justificacion: string;
    inmuebles: number;
    criticos: Antes_Despues;
    personas: Antes_Despues;
}

interface NavItem {
    label: string;
    href: string;
    icon: string;
    active?: boolean;
}

interface Kpi {
    icon: string;
    valor: string;
    etiqueta: string;
    iconBg: string;
    iconColor: string;
    valorColor: string;
}

/* ───────────────────────── Datos ───────────────────────── */

const LOCALIDADES: Localidad[] = [
    "Sur Occidente",
    "Sur Oriente",
    "Riomar",
    "Norte-Centro Histórico",
    "Metropolitana",
];

const AMENAZAS: Record<TipoAmenaza, string> = {
    inundacion: "Inundación",
    deslizamiento: "Deslizamiento",
    incendio_forestal: "Incendio forestal",
};

const MEDIDAS: Record<
    Medida,
    { label: string; badge: string; texto: string; criterio: string }
> = {
    reubicar: {
        label: "Reubicar",
        badge: "bg-critical-surface text-on-critical-surface",
        texto: "text-on-critical-surface",
        criterio: "Inmuebles en nivel crítico no mitigable en sitio.",
    },
    mitigar: {
        label: "Mitigar",
        badge: "bg-high-risk-surface text-on-high-risk-surface",
        texto: "text-on-high-risk-surface",
        criterio: "Obras de drenaje, contención o refuerzo estructural.",
    },
    vigilar: {
        label: "Vigilar",
        badge: "bg-medium-risk-surface text-on-medium-risk-surface",
        texto: "text-on-medium-risk-surface",
        criterio: "Monitoreo periódico en campo y seguimiento estacional.",
    },
    comunicar: {
        label: "Comunicar",
        badge: "bg-ice-blue text-on-ice-blue",
        texto: "text-on-ice-blue",
        criterio: "Alertas preventivas y socialización comunitaria.",
    },
};

const PLAN: PlanZona[] = [
    {
        orden: 1,
        zona: "La Manga",
        codigo: "ZN-014",
        localidad: "Sur Occidente",
        amenaza: "deslizamiento",
        medida: "reubicar",
        justificacion:
            "Pendiente elevada sin muro de contención y alta concentración de hogares en nivel crítico.",
        inmuebles: 1420,
        criticos: { antes: 412, despues: 48 },
        personas: { antes: 1580, despues: 185 },
    },
    {
        orden: 2,
        zona: "El Bosque",
        codigo: "ZN-021",
        localidad: "Sur Occidente",
        amenaza: "inundacion",
        medida: "mitigar",
        justificacion:
            "Cercanía a cauce de arroyo y tramos con déficit de alcantarillado pluvial.",
        inmuebles: 1890,
        criticos: { antes: 365, despues: 94 },
        personas: { antes: 1320, despues: 340 },
    },
    {
        orden: 3,
        zona: "Rebolo",
        codigo: "ZN-008",
        localidad: "Sur Oriente",
        amenaza: "inundacion",
        medida: "mitigar",
        justificacion:
            "Exposición recurrente a encharcamientos y vulnerabilidad física regular en viviendas.",
        inmuebles: 1640,
        criticos: { antes: 298, despues: 82 },
        personas: { antes: 1010, despues: 295 },
    },
    {
        orden: 4,
        zona: "Las Flores",
        codigo: "ZN-003",
        localidad: "Riomar",
        amenaza: "incendio_forestal",
        medida: "vigilar",
        justificacion:
            "Franja de vegetación seca colindante con zona residencial de borde costero.",
        inmuebles: 920,
        criticos: { antes: 118, despues: 58 },
        personas: { antes: 340, despues: 175 },
    },
    {
        orden: 5,
        zona: "Barrio Abajo",
        codigo: "ZN-011",
        localidad: "Norte-Centro Histórico",
        amenaza: "inundacion",
        medida: "comunicar",
        justificacion:
            "Riesgo moderado estacional; prioridad en alertas tempranas y rutas comunitarias.",
        inmuebles: 610,
        criticos: { antes: 52, despues: 28 },
        personas: { antes: 170, despues: 95 },
    },
];

const NAV_ITEMS: NavItem[] = [
    { label: "Inicio", href: "../barranquilla-previene-home/BarranquillaPrevieneHome.html", icon: "home" },
    { label: "Mapa de Riesgos", href: "#mapa-riesgos", icon: "map" },
    { label: "Datos y Carga", href: "#datos-carga", icon: "upload_file" },
    { label: "Visitas Domiciliarias", href: "#visitas-domiciliarias", icon: "home_work" },
    { label: "Plan de Prevención", href: "../plan-de-prevencion/PlanDePrevencion.html", icon: "verified_user", active: true },
    { label: "Indicadores", href: "../indicadores/Indicadores.html", icon: "bar_chart" },
    { label: "Alertas", href: "#alertas", icon: "notifications_active" },
    { label: "Reportes", href: "../reportes/Reportes.html", icon: "description" },
    { label: "Configuración", href: "../configuracion/Configuracion.html", icon: "settings" },
];

const KPIS: Kpi[] = [
    { icon: "apartment", valor: "6.480", etiqueta: "Total de inmuebles en plan", iconBg: "bg-ice-blue", iconColor: "text-secondary", valorColor: "text-primary" },
    { icon: "groups", valor: "23.140", etiqueta: "Total de personas cubiertas", iconBg: "bg-ice-blue", iconColor: "text-secondary", valorColor: "text-primary" },
    { icon: "trending_down", valor: "1.245 → 310", etiqueta: "Críticos antes vs. después", iconBg: "bg-critical-surface", iconColor: "text-critical-red", valorColor: "text-critical-red" },
    { icon: "shield_with_heart", valor: "4.420 → 1.090", etiqueta: "Personas en crítico antes vs. después", iconBg: "bg-low-risk-surface", iconColor: "text-low-risk-green", valorColor: "text-low-risk-green" },
];

/* ───────────────────────── Utilidades ───────────────────────── */

/** Formato con punto como separador de miles: 1420 → "1.420" */
const fmt = (n: number): string => n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");

const ordenBadge = (orden: number): string => {
    if (orden <= 2) return "bg-primary text-on-primary";
    if (orden <= 4) return "bg-secondary text-on-secondary";
    return "bg-ice-blue text-on-ice-blue";
};

const FILL = { fontVariationSettings: "'FILL' 1" } as const;

/* ───────────────────────── Subcomponentes ───────────────────────── */

interface IconProps {
    name: string;
    size?: number;
    className?: string;
    filled?: boolean;
}

function Icon({ name, size = 20, className = "", filled = false }: IconProps) {
    return (
        <span
            className={`material-symbols-outlined ${className}`}
            style={{ fontSize: size, ...(filled ? FILL : {}) }}
            aria-hidden="true"
        >
            {name}
        </span>
    );
}

interface SidebarProps {
    open: boolean;
    onClose: () => void;
}

function Sidebar({ open, onClose }: SidebarProps) {
    return (
        <aside
            id="app-sidebar"
            aria-label="Navegación institucional"
            className={`fixed inset-y-0 left-0 z-50 w-sidebar lg:w-[232px] xl:w-sidebar bg-primary text-on-primary flex flex-col justify-between shrink-0 transform lg:translate-x-0 lg:static lg:min-h-screen transition-transform duration-drawer-enter ease-drawer-enter ${open ? "translate-x-0" : "-translate-x-full"
                }`}
        >
            <div>
                <div className="relative px-gutter-lg pt-gutter-xl pb-gutter-lg flex flex-col items-center text-center gap-gutter-sm">
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label="Cerrar menú lateral"
                        className="lg:hidden absolute top-gutter-md right-gutter-md p-gutter-xs rounded text-on-primary/80 hover:text-on-primary hover:bg-secondary/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                    >
                        <Icon name="close" />
                    </button>

                    <div
                        className="w-12 h-12 rounded-full bg-on-primary/10 border border-on-primary/20 flex items-center justify-center shrink-0"
                        aria-hidden="true"
                    >
                        <svg viewBox="0 0 40 40" className="w-8 h-8" fill="none" xmlns="http://www.w3.org/2000/svg">
                            <path d="M20 4L33 9V19C33 27.5 27.4 33.8 20 36C12.6 33.8 7 27.5 7 19V9L20 4Z" fill="#0756B9" stroke="#FFFFFF" strokeWidth="1.75" />
                            <path d="M20 8L29 11.5V19C29 25.1 25.1 29.8 20 31.6C14.9 29.8 11 25.1 11 19V11.5L20 8Z" fill="#082B59" />
                            <path d="M13 22H27L25 26H15L13 22Z" fill="#FFC928" />
                            <circle cx="20" cy="15.5" r="3" fill="#FFFFFF" />
                            <path d="M15 19.5C15 17.8 17.2 17 20 17C22.8 17 25 17.8 25 19.5" stroke="#16A56A" strokeWidth="2" strokeLinecap="round" />
                        </svg>
                    </div>
                    <div className="flex flex-col items-center">
                        <span className="font-label text-label-sm text-ice-blue tracking-wide uppercase">Alcaldía de Barranquilla</span>
                        <span className="font-label text-label-md text-on-primary tracking-wide">BARRANQUILLA PREVIENE</span>
                    </div>
                </div>

                <nav className="px-gutter-md py-gutter-md" aria-label="Menú principal">
                    <ul className="flex flex-col gap-gutter-xs">
                        {NAV_ITEMS.map((item) => (
                            <li key={item.label}>
                                <a
                                    href={item.href}
                                    aria-current={item.active ? "page" : undefined}
                                    className={`flex items-center gap-gutter-md px-gutter-lg py-gutter-md rounded transition-colors duration-state-change ease-state-change ${item.active
                                            ? "bg-secondary text-on-secondary shadow-sm"
                                            : "text-on-primary/85 hover:bg-secondary/40 hover:text-on-primary"
                                        }`}
                                >
                                    <Icon name={item.icon} className="shrink-0" filled={item.active} />
                                    <span className="font-label text-label-lg">{item.label}</span>
                                </a>
                            </li>
                        ))}
                    </ul>
                </nav>
            </div>

            <div className="px-gutter-md pt-gutter-md pb-gutter-xl">
                <svg viewBox="0 0 200 56" className="w-full h-12 mb-gutter-sm opacity-85" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                    <path d="M0 52H200" stroke="#38BDF8" strokeWidth="1.5" strokeOpacity="0.4" />
                    <path d="M12 52L46 18L82 52" stroke="#38BDF8" strokeWidth="1.5" />
                    <path d="M46 18V52" stroke="#38BDF8" strokeWidth="1.5" />
                    <path d="M24 40L46 24L68 40" stroke="#EAF3FF" strokeWidth="1" strokeOpacity="0.6" />
                    <rect x="92" y="28" width="14" height="24" fill="#0756B9" fillOpacity="0.6" />
                    <rect x="110" y="16" width="16" height="36" fill="#0756B9" fillOpacity="0.8" />
                    <rect x="130" y="24" width="12" height="28" fill="#0756B9" fillOpacity="0.5" />
                    <rect x="146" y="32" width="18" height="20" fill="#0756B9" fillOpacity="0.7" />
                    <rect x="168" y="22" width="14" height="30" fill="#0756B9" fillOpacity="0.5" />
                </svg>
                <p className="font-title text-title-md text-on-primary text-center leading-tight">
                    Barranquilla
                    <br />
                    <span className="text-accent">es vida</span>
                </p>
            </div>
        </aside>
    );
}

interface HeaderProps {
    sidebarOpen: boolean;
    onOpenSidebar: () => void;
}

function Header({ sidebarOpen, onOpenSidebar }: HeaderProps) {
    return (
        <header className="bg-surface border-b border-outline px-gutter-lg md:px-gutter-2xl py-gutter-md flex items-center justify-between gap-gutter-md sticky top-0 z-30">
            <div className="flex items-center gap-gutter-md min-w-0">
                <button
                    type="button"
                    onClick={onOpenSidebar}
                    aria-label="Abrir menú de navegación"
                    aria-controls="app-sidebar"
                    aria-expanded={sidebarOpen}
                    className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded bg-ice-blue text-primary hover:bg-secondary hover:text-on-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary transition-colors duration-state-change"
                >
                    <Icon name="menu" size={22} />
                </button>

                <div className="flex items-center gap-gutter-md min-w-0">
                    <div className="w-10 h-10 rounded-md bg-ice-blue border border-outline flex items-center justify-center shrink-0" aria-hidden="true">
                        <svg viewBox="0 0 36 36" className="w-7 h-7" fill="none" xmlns="http://www.w3.org/2000/svg">
                            <path d="M18 3L30 7.5V17.5C30 25.2 24.9 31.1 18 33C11.1 31.1 6 25.2 6 17.5V7.5L18 3Z" fill="#082B59" stroke="#0756B9" strokeWidth="1.5" />
                            <circle cx="18" cy="14" r="2.5" fill="#FFFFFF" />
                            <circle cx="13" cy="16" r="2" fill="#EAF3FF" />
                            <circle cx="23" cy="16" r="2" fill="#EAF3FF" />
                            <path d="M11 23C11 20.5 14 19 18 19C22 19 25 20.5 25 23" stroke="#FFC928" strokeWidth="2" strokeLinecap="round" />
                            <path d="M12 26.5H24" stroke="#16A56A" strokeWidth="2" strokeLinecap="round" />
                        </svg>
                    </div>
                    <div className="flex items-center gap-gutter-lg min-w-0">
                        <div className="flex flex-col leading-none">
                            <span className="font-label text-label-sm text-primary tracking-wider uppercase">BARRANQUILLA</span>
                            <span className="font-headline text-headline-md text-secondary tracking-tight">PREVIENE</span>
                        </div>
                        <div className="hidden md:block h-8 w-px bg-outline shrink-0" aria-hidden="true" />
                        <p className="hidden md:block font-body text-body-sm text-on-surface-variant text-pretty">
                            Gestión del Riesgo para una ciudad más segura
                        </p>
                    </div>
                </div>
            </div>

            <div className="flex items-center gap-gutter-md md:gap-gutter-lg shrink-0">
                <button
                    type="button"
                    aria-label="Notificaciones: 3 alertas nuevas"
                    className="relative inline-flex items-center justify-center w-10 h-10 rounded-full bg-background text-primary border border-outline hover:bg-ice-blue focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary transition-colors duration-state-change"
                >
                    <Icon name="notifications" size={22} />
                    <span
                        aria-hidden="true"
                        className="absolute -top-1 -right-1 inline-flex items-center justify-center min-w-[20px] h-5 px-gutter-xs rounded-full bg-on-critical-surface text-on-primary font-label text-label-sm tabular-nums"
                    >
                        3
                    </span>
                </button>

                <div className="flex items-center gap-gutter-md pl-gutter-sm border-l border-outline">
                    <img
                        src="https://lh3.googleusercontent.com/aida/ALJJyrBSJe1R-6uT45ZTJdM3vX88P79itcYvWUzzZnI_JTAB8UikO21uyyhMAlm2uiv-ZO_cXyQw4v4JqBxrLU8MjYNMQ3ZJOXUFhhehlOBXFXTjChIdTvWTixmjTofD7VY7IsG23QSVW0xLyKNFlAEPdrCryrW7uYmdENnCK2gFc0_t-Z393y2vC4_nXSsPAarHyK1kdzjNJ84ldpvfj-nZ5X55v39Uzdah_DRXpRPstGL4Jb-PEN9VEAWzMCGC"
                        alt="Juan Pérez, Funcionario"
                        className="w-10 h-10 rounded-full object-cover border border-outline shrink-0"
                    />
                    <div className="hidden sm:flex flex-col">
                        <span className="font-title text-title-sm text-primary">Juan Pérez</span>
                        <span className="font-label text-label-md text-on-surface-variant">Funcionario</span>
                    </div>
                    <Icon name="expand_more" size={18} className="hidden sm:inline-block text-on-surface-variant" />
                </div>
            </div>
        </header>
    );
}

interface SelectFieldProps<T extends string> {
    id: string;
    label: string;
    value: T;
    options: { value: T; label: string }[];
    onChange: (value: T) => void;
}

function SelectField<T extends string>({ id, label, value, options, onChange }: SelectFieldProps<T>) {
    return (
        <div className="flex flex-col gap-gutter-xs">
            <label htmlFor={id} className="font-label text-label-md text-on-surface-variant">
                {label}
            </label>
            <select
                id={id}
                value={value}
                onChange={(e) => onChange(e.target.value as T)}
                className="rounded bg-surface border border-outline px-gutter-md py-gutter-sm font-body text-body-sm text-on-surface focus:border-secondary focus:ring-secondary"
            >
                {options.map((o) => (
                    <option key={o.value} value={o.value}>
                        {o.label}
                    </option>
                ))}
            </select>
        </div>
    );
}

function KpiCard({ icon, valor, etiqueta, iconBg, iconColor, valorColor }: Kpi) {
    return (
        <article className="bg-surface text-on-surface rounded-md border border-outline p-gutter-xl shadow-sm flex items-center gap-gutter-lg h-full">
            <div className={`w-12 h-12 rounded-md flex items-center justify-center shrink-0 ${iconBg} ${iconColor}`}>
                <Icon name={icon} size={24} filled />
            </div>
            <div className="flex flex-col">
                <p className={`font-kpi text-kpi-figure tabular-nums ${valorColor}`}>{valor}</p>
                <p className="font-body text-body-sm text-on-surface-variant">{etiqueta}</p>
            </div>
        </article>
    );
}

function PlanRow({ fila }: { fila: PlanZona }) {
    const medida = MEDIDAS[fila.medida];
    return (
        <tr className="hover:bg-ice-blue/40 transition-colors duration-state-change">
            <td className="py-gutter-md px-gutter-md">
                <span className={`inline-flex items-center justify-center w-8 h-8 rounded-full font-label text-label-md tabular-nums ${ordenBadge(fila.orden)}`}>
                    {fila.orden}
                </span>
            </td>
            <td className="py-gutter-md px-gutter-md">
                <div className="flex flex-col">
                    <span className="font-title text-title-sm text-primary">{fila.zona}</span>
                    <span className="font-body text-body-sm text-on-surface-variant">
                        {fila.localidad} · <span className="font-mono text-mono-sm">{fila.codigo}</span>
                    </span>
                </div>
            </td>
            <td className="py-gutter-md px-gutter-md">
                <span className="font-body text-body-sm text-on-surface">{AMENAZAS[fila.amenaza]}</span>
            </td>
            <td className="py-gutter-md px-gutter-md">
                <span className={`inline-flex items-center px-gutter-md py-gutter-xs rounded-full font-label text-label-md ${medida.badge}`}>
                    {medida.label}
                </span>
            </td>
            <td className="py-gutter-md px-gutter-md max-w-xs">
                <p className="font-body text-body-sm text-on-surface-variant text-pretty">{fila.justificacion}</p>
            </td>
            <td className="py-gutter-md px-gutter-md text-right font-label text-label-lg text-primary tabular-nums">
                {fmt(fila.inmuebles)}
            </td>
            <td className="py-gutter-md px-gutter-md text-right tabular-nums">
                <span className="font-label text-label-lg text-on-critical-surface">{fmt(fila.criticos.antes)}</span>
                <span className="text-muted mx-gutter-xs">→</span>
                <span className="font-label text-label-lg text-on-low-risk-surface">{fmt(fila.criticos.despues)}</span>
            </td>
            <td className="py-gutter-md px-gutter-md text-right tabular-nums">
                <span className="font-body text-body-sm text-on-surface">{fmt(fila.personas.antes)}</span>
                <span className="text-muted mx-gutter-xs">→</span>
                <span className="font-label text-label-md text-on-low-risk-surface">{fmt(fila.personas.despues)}</span>
            </td>
        </tr>
    );
}

function ReduccionBar({ fila }: { fila: PlanZona }) {
    const { antes, despues } = fila.criticos;
    const restante = Math.round((despues / antes) * 100);
    const tinte = fila.medida === "reubicar" ? "bg-critical-red/30" : "bg-high-risk-orange/40";
    return (
        <div className="flex flex-col gap-gutter-xs">
            <div className="flex items-center justify-between">
                <span className="font-label text-label-md text-primary">
                    {fila.zona} ({MEDIDAS[fila.medida].label})
                </span>
                <span className="font-label text-label-sm text-on-surface-variant tabular-nums">
                    {fmt(antes)} → {fmt(despues)} inmuebles
                </span>
            </div>
            <div
                className="w-full h-3 rounded-full bg-surface-variant overflow-hidden flex"
                role="img"
                aria-label={`${fila.zona}: reducción de ${100 - restante}% de inmuebles críticos`}
            >
                <div className="h-full bg-low-risk-green" style={{ width: `${restante}%` }} />
                <div className={`h-full ${tinte}`} style={{ width: `${100 - restante}%` }} />
            </div>
        </div>
    );
}

/* ───────────────────────── Página ───────────────────────── */

export default function PlanDePrevencion() {
    const [sidebarOpen, setSidebarOpen] = useState<boolean>(false);
    const [localidad, setLocalidad] = useState<FiltroLocalidad>("todas");
    const [amenaza, setAmenaza] = useState<FiltroAmenaza>("todas");
    const [medida, setMedida] = useState<FiltroMedida>("todas");

    const filas = useMemo<PlanZona[]>(
        () =>
            PLAN.filter(
                (f) =>
                    (localidad === "todas" || f.localidad === localidad) &&
                    (amenaza === "todas" || f.amenaza === amenaza) &&
                    (medida === "todas" || f.medida === medida)
            ),
        [localidad, amenaza, medida]
    );

    const localidadOpts: { value: FiltroLocalidad; label: string }[] = [
        { value: "todas", label: "Todas las localidades" },
        ...LOCALIDADES.map((l) => ({ value: l, label: l })),
    ];
    const amenazaOpts: { value: FiltroAmenaza; label: string }[] = [
        { value: "todas", label: "Todas las amenazas" },
        ...(Object.keys(AMENAZAS) as TipoAmenaza[]).map((k) => ({ value: k, label: AMENAZAS[k] })),
    ];
    const medidaOpts: { value: FiltroMedida; label: string }[] = [
        { value: "todas", label: "Todas las medidas" },
        ...(Object.keys(MEDIDAS) as Medida[]).map((k) => ({ value: k, label: MEDIDAS[k].label })),
    ];

    return (
        <div className="bg-background text-on-background font-body antialiased">
            {sidebarOpen && (
                <div
                    className="fixed inset-0 z-40 bg-primary/50 lg:hidden"
                    aria-hidden="true"
                    onClick={() => setSidebarOpen(false)}
                />
            )}

            <div className="min-h-screen flex flex-col lg:flex-row">
                <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />

                <div className="flex-1 min-w-0 flex flex-col">
                    <Header sidebarOpen={sidebarOpen} onOpenSidebar={() => setSidebarOpen(true)} />

                    <main id="plan-prevencion" className="flex-1 p-gutter-lg md:p-gutter-2xl xl:p-section flex flex-col gap-gutter-2xl">
                        {/* Encabezado y filtros */}
                        <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-gutter-lg">
                            <div className="flex flex-col gap-gutter-xs">
                                <div className="flex items-center gap-gutter-sm">
                                    <span className="inline-flex items-center px-gutter-md py-gutter-xs rounded-full bg-ice-blue text-on-ice-blue font-label text-label-md">
                                        Plan por zona
                                    </span>
                                    <span className="font-body text-body-sm text-on-surface-variant">
                                        * Cifras demostrativas de referencia operativa
                                    </span>
                                </div>
                                <h1 className="font-headline text-headline-lg text-primary">Plan de Prevención</h1>
                                <p className="font-body text-body-md text-on-surface-variant text-pretty max-w-prose">
                                    Priorización técnica de medidas por zona según el riesgo calculado y la reducción proyectada de inmuebles y personas en nivel crítico.
                                </p>
                            </div>

                            <div className="flex flex-wrap items-center gap-gutter-md">
                                <SelectField id="filtro-localidad" label="Localidad" value={localidad} options={localidadOpts} onChange={setLocalidad} />
                                <SelectField id="filtro-amenaza" label="Tipo de amenaza" value={amenaza} options={amenazaOpts} onChange={setAmenaza} />
                                <SelectField id="filtro-medida" label="Medida asignada" value={medida} options={medidaOpts} onChange={setMedida} />
                            </div>
                        </section>

                        {/* KPIs */}
                        <section aria-label="Resumen de impacto del plan" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-gutter-lg items-stretch">
                            {KPIS.map((k) => (
                                <KpiCard key={k.etiqueta} {...k} />
                            ))}
                        </section>

                        {/* Tabla */}
                        <section aria-label="Matriz de priorización por zona">
                            <article className="bg-surface text-on-surface rounded-md border border-outline p-gutter-xl shadow-sm flex flex-col gap-gutter-lg">
                                <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
                                    <div className="flex items-center gap-gutter-sm">
                                        <Icon name="format_list_numbered" size={22} className="text-secondary" filled />
                                        <div>
                                            <h2 className="font-title text-title-md text-primary">Priorización de intervención por zona</h2>
                                            <p className="font-body text-body-sm text-on-surface-variant">
                                                Orden calculado por el sistema según exposición, vulnerabilidad y medida recomendada.
                                            </p>
                                        </div>
                                    </div>
                                    <a
                                        href="../indicadores/Indicadores.html"
                                        className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded text-secondary hover:bg-ice-blue focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary transition-colors duration-state-change ease-state-change shrink-0"
                                    >
                                        <span className="font-label text-label-md">Ver indicadores</span>
                                        <Icon name="arrow_forward" size={16} />
                                    </a>
                                </header>

                                <div className="overflow-x-auto">
                                    <table className="w-full text-left border-collapse">
                                        <thead>
                                            <tr className="border-b border-outline bg-background">
                                                {["Orden", "Zona / Localidad", "Amenaza", "Medida", "Justificación"].map((h) => (
                                                    <th key={h} scope="col" className="py-gutter-md px-gutter-md font-label text-label-md text-primary">
                                                        {h}
                                                    </th>
                                                ))}
                                                {["Inmuebles", "Críticos antes / después", "Personas antes / después"].map((h) => (
                                                    <th key={h} scope="col" className="py-gutter-md px-gutter-md font-label text-label-md text-primary text-right">
                                                        {h}
                                                    </th>
                                                ))}
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-outline">
                                            {filas.length > 0 ? (
                                                filas.map((f) => <PlanRow key={f.codigo} fila={f} />)
                                            ) : (
                                                <tr>
                                                    <td colSpan={8} className="py-section px-gutter-md text-center font-body text-body-md text-on-surface-variant">
                                                        Ninguna zona coincide con los filtros seleccionados.
                                                    </td>
                                                </tr>
                                            )}
                                        </tbody>
                                    </table>
                                </div>
                            </article>
                        </section>

                        {/* Comparativa visual */}
                        <section aria-label="Distribución de medidas y reducción proyectada" className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-xl">
                            <article className="bg-surface text-on-surface rounded-md border border-outline p-gutter-xl shadow-sm flex flex-col gap-gutter-lg">
                                <header className="flex items-center gap-gutter-sm">
                                    <Icon name="analytics" className="text-secondary" />
                                    <h2 className="font-title text-title-md text-primary">Reducción de inmuebles críticos por zona</h2>
                                </header>
                                <div className="flex flex-col gap-gutter-md">
                                    {PLAN.slice(0, 3).map((f) => (
                                        <ReduccionBar key={f.codigo} fila={f} />
                                    ))}
                                </div>
                            </article>

                            <article className="bg-surface text-on-surface rounded-md border border-outline p-gutter-xl shadow-sm flex flex-col justify-between gap-gutter-lg">
                                <header className="flex items-center gap-gutter-sm">
                                    <Icon name="rule" className="text-secondary" />
                                    <h2 className="font-title text-title-md text-primary">Criterios de medida del plan</h2>
                                </header>
                                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
                                    {(Object.keys(MEDIDAS) as Medida[]).map((k) => (
                                        <li key={k} className="p-gutter-md rounded bg-background border border-outline flex flex-col gap-gutter-xs">
                                            <span className={`font-title text-title-sm ${MEDIDAS[k].texto}`}>{MEDIDAS[k].label}</span>
                                            <span className="font-body text-body-sm text-on-surface-variant">{MEDIDAS[k].criterio}</span>
                                        </li>
                                    ))}
                                </ul>
                            </article>
                        </section>
                    </main>

                    {/* Footer */}
                    <footer className="bg-primary text-on-primary px-gutter-2xl py-gutter-lg relative overflow-hidden flex items-center justify-center">
                        <div className="relative z-10 flex items-center gap-gutter-sm text-center">
                            <Icon name="verified_user" size={22} className="text-on-primary" />
                            <p className="font-title text-title-md text-on-primary">
                                Juntos construimos una <span className="text-accent">Barranquilla</span> más resiliente
                            </p>
                        </div>
                        <svg viewBox="0 0 240 44" className="hidden md:block absolute right-gutter-2xl bottom-0 h-10 w-auto opacity-30 pointer-events-none" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
                            <path d="M0 40H240" stroke="#EAF3FF" strokeWidth="1" />
                            <rect x="20" y="18" width="14" height="22" stroke="#EAF3FF" strokeWidth="1" />
                            <rect x="42" y="10" width="18" height="30" stroke="#EAF3FF" strokeWidth="1" />
                            <rect x="68" y="22" width="12" height="18" stroke="#EAF3FF" strokeWidth="1" />
                            <path d="M94 40L128 12L162 40" stroke="#EAF3FF" strokeWidth="1.2" />
                            <path d="M128 12V40" stroke="#EAF3FF" strokeWidth="1.2" />
                            <rect x="176" y="14" width="16" height="26" stroke="#EAF3FF" strokeWidth="1" />
                            <rect x="200" y="20" width="20" height="20" stroke="#EAF3FF" strokeWidth="1" />
                        </svg>
                    </footer>
                </div>
            </div>
        </div>
    );
}