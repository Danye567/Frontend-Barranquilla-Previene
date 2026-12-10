import { useCallback, useEffect, useState } from 'react'
import { isAxiosError } from 'axios'
import { SESION_EXPIRADA } from '../../services/api'
import { borrarSesion, cerrarSesion, leerSesion, verificarSesion } from '../../modules/auth/services/auth.service'
import type { SesionUsuario } from '../../modules/auth/types/auth.types'

// Sesión del funcionario. Lo guardado en el navegador solo sirve para pintar rápido: al
// abrir la página se confirma con GET /api/sesion. Ocultar un dato en la pantalla no lo
// protege; quien protege los datos es el servidor, que revisa el rol en cada petición.
export function useAuth() {
  const [sesion, setSesion] = useState<SesionUsuario | null>(leerSesion)
  const [verificando, setVerificando] = useState<boolean>(() => leerSesion() !== null)

  useEffect(() => {
    const expirada = () => { borrarSesion(); setSesion(null) }
    window.addEventListener(SESION_EXPIRADA, expirada)
    return () => window.removeEventListener(SESION_EXPIRADA, expirada)
  }, [])

  useEffect(() => {
    if (!leerSesion()) return
    let activo = true
    verificarSesion()
      .then(s => { if (activo) setSesion(s) })
      .catch(err => {
        // Solo un 401 cierra la sesión; si el servidor no responde, se deja como está.
        if (activo && isAxiosError(err) && err.response?.status === 401) { borrarSesion(); setSesion(null) }
      })
      .finally(() => { if (activo) setVerificando(false) })
    return () => { activo = false }
  }, [])

  const salir = useCallback(async () => {
    try { await cerrarSesion() } finally { setSesion(null) }
  }, [])

  return { sesion, verificando, salir }
}
