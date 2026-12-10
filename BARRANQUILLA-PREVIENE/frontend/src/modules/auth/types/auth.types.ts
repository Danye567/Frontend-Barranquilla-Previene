export type Rol = 'oficina' | 'campo'

// Lo que devuelven POST /api/login y GET /api/sesion dentro de "data".
export interface UsuarioSesion {
  id_usuario: number
  nombre: string
  usuario: string
  rol: Rol
}

// Lo que se guarda en el navegador solo para mostrarlo. No es la sesión: la sesión es la
// cookie HttpOnly, y el servidor revisa el rol en cada petición.
export interface SesionUsuario {
  nombre: string
  usuario: string
  rol: Rol
}
