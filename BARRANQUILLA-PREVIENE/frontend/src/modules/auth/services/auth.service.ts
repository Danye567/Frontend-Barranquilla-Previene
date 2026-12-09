import { api } from '../../../services/api'
import type { LoginRespuesta, Rol, SesionUsuario } from '../types/auth.types'

const ETIQUETA_ROL: Record<Rol, string> = { oficina: 'Funcionario de oficina', campo: 'Funcionario de campo' }

// Clave que lee el panel (Home) para saber si hay sesión.
export const CLAVE_SESION = 'bp_usuario'

export function leerSesion(): SesionUsuario | null {
  try {
    const u = JSON.parse(localStorage.getItem(CLAVE_SESION) ?? 'null')
    return u && typeof u.nombre === 'string' && typeof u.rol === 'string' ? u : null
  } catch { return null }
}

// TEMPORAL: usuario de prueba mientras no existe el backend. Solo activo con `npm run dev`
// (o con VITE_LOGIN_DEMO=true). Eliminar cuando /login real esté disponible.
const DEMO_ACTIVO = import.meta.env.DEV || import.meta.env.VITE_LOGIN_DEMO === 'true'

export async function iniciarSesion(usuario: string, contrasena: string): Promise<SesionUsuario> {
  if (DEMO_ACTIVO && usuario === 'aa' && contrasena === 'aa') {
    const sesion: SesionUsuario = { nombre: 'Usuario de prueba', rol: ETIQUETA_ROL.oficina }
    localStorage.setItem(CLAVE_SESION, JSON.stringify(sesion))
    return sesion
  }
  const { data } = await api.post<LoginRespuesta>('/login', { usuario, contrasena })
  const sesion: SesionUsuario = { nombre: data.nombre ?? data.usuario ?? usuario, rol: ETIQUETA_ROL[data.rol] ?? 'Funcionario' }
  localStorage.setItem(CLAVE_SESION, JSON.stringify(sesion))
  return sesion
}
