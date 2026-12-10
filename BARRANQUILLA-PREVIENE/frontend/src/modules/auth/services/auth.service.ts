import { enviar, obtener } from '../../../services/api'
import { olvidarDatos } from '../../funcionario/datos'
import type { Rol, SesionUsuario, UsuarioSesion } from '../types/auth.types'

export const ETIQUETA_ROL: Record<Rol, string> = { oficina: 'Funcionario de oficina', campo: 'Funcionario de campo' }

// Clave del navegador donde se guarda el nombre y el rol para mostrarlos.
export const CLAVE_SESION = 'bp_usuario'

function esRol(valor: unknown): valor is Rol {
  return valor === 'oficina' || valor === 'campo'
}

function guardar(usuario: UsuarioSesion): SesionUsuario {
  const sesion: SesionUsuario = { nombre: usuario.nombre, usuario: usuario.usuario, rol: usuario.rol }
  localStorage.setItem(CLAVE_SESION, JSON.stringify(sesion))
  return sesion
}

export function leerSesion(): SesionUsuario | null {
  try {
    const u = JSON.parse(localStorage.getItem(CLAVE_SESION) ?? 'null')
    return u && typeof u.nombre === 'string' && typeof u.usuario === 'string' && esRol(u.rol) ? u : null
  } catch { return null }
}

export function borrarSesion(): void {
  localStorage.removeItem(CLAVE_SESION)
}

export async function iniciarSesion(usuario: string, contrasena: string): Promise<SesionUsuario> {
  return guardar(await enviar<UsuarioSesion>('/login', { usuario, contrasena }))
}

// Pregunta al servidor si la cookie sigue siendo válida. Si no, lanza un error 401.
export async function verificarSesion(): Promise<SesionUsuario> {
  return guardar(await obtener<UsuarioSesion>('/sesion'))
}

export async function cerrarSesion(): Promise<void> {
  try { await enviar('/logout') } finally { borrarSesion(); olvidarDatos() }
}
