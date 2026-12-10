import axios from 'axios'
import type { Respuesta } from '../shared/types/api.types'

// Ruta base de la API (POST /api/login, etc.). Se puede cambiar con VITE_API_URL.
// withCredentials envía la cookie de sesión, que es HttpOnly: el código no la puede leer.
// timeout: si el servidor no responde en 30 segundos, la petición falla y la pantalla
// muestra el error, en vez de quedarse en "Cargando" para siempre.
export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? '/api',
  withCredentials: true,
  timeout: 30000,
})

// Evento que se emite cuando el servidor responde 401: la sesión no existe o venció.
export const SESION_EXPIRADA = 'bp:sesion-expirada'

api.interceptors.response.use(
  respuesta => respuesta,
  error => {
    // El 401 del propio login es "usuario o contraseña incorrectos", no una sesión vencida.
    if (axios.isAxiosError(error) && error.response?.status === 401 && error.config?.url !== '/login') {
      window.dispatchEvent(new Event(SESION_EXPIRADA))
    }
    return Promise.reject(error)
  },
)

// Devuelven directamente el contenido de "data".
export async function obtener<T>(ruta: string): Promise<T> {
  const { data } = await api.get<Respuesta<T>>(ruta)
  return data.data
}

export async function obtenerConMeta<T, M>(ruta: string): Promise<Respuesta<T, M>> {
  const { data } = await api.get<Respuesta<T, M>>(ruta)
  return data
}

export async function enviar<T>(ruta: string, cuerpo?: unknown): Promise<T> {
  const { data } = await api.post<Respuesta<T>>(ruta, cuerpo)
  return data.data
}
