import type { ReactNode } from 'react'
import { NIV } from '../../publico/niveles'
import type { Nivel } from '../../publico/niveles'

// Piezas que usan varias ventanas. Se pueden usar libremente; para cambiarlas, avisar al grupo.
export const Badge = ({ n }: { n: Nivel }) => <span className={`pub-badge n-${n}`}>{NIV[n][0]}</span>
export const Kpi = ({ v, l, c = '' }: { v: ReactNode; l: string; c?: string }) => <div className={`fn-kpi ${c}`}><b>{v}</b><span>{l}</span></div>
export const Barra = ({ pct, color = 'var(--blue)' }: { pct: number; color?: string }) => <div className="fn-bar"><i style={{ width: `${Math.max(0, Math.min(100, pct))}%`, background: color }} /></div>
