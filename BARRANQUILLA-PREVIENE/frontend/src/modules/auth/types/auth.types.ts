export type Rol = 'oficina' | 'campo'

export interface LoginRespuesta {
  usuario?: string
  nombre?: string
  rol: Rol
}

export interface SesionUsuario {
  nombre: string
  rol: string
}
