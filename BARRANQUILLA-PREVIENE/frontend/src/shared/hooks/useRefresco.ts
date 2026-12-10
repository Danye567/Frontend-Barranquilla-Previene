import { useEffect, useRef } from 'react'

// Cada cuánto se vuelven a pedir los datos al servidor.
const CADA_MS = 15000

// Ejecuta "pedir" cada 15 segundos y al volver a la pestaña, para que las pantallas
// muestren los cambios del servidor sin recargar. Con la pestaña oculta no pide nada.
export function useRefresco(pedir: () => void) {
  const actual = useRef(pedir)
  useEffect(() => { actual.current = pedir })
  useEffect(() => {
    const ejecutar = () => { if (!document.hidden) actual.current() }
    const reloj = setInterval(ejecutar, CADA_MS)
    window.addEventListener('focus', ejecutar)
    return () => { clearInterval(reloj); window.removeEventListener('focus', ejecutar) }
  }, [])
}
