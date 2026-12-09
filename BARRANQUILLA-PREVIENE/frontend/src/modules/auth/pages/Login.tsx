import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { isAxiosError } from 'axios'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { Skeleton } from 'boneyard-js/react'
import { iniciarSesion, leerSesion } from '../services/auth.service'
import './login.css'

export default function Login() {
  const navigate = useNavigate()
  const [usuario, setUsuario] = useState('')
  const [contrasena, setContrasena] = useState('')
  const [error, setError] = useState('')
  const [cargando, setCargando] = useState(false)
  // El esqueleto se muestra solo mientras carga el contenido de la página (logos y tipografías),
  // nunca al enviar el formulario.
  const [contenidoListo, setContenidoListo] = useState(false)

  useEffect(() => {
    let activo = true
    const logos = ['/images/barranquilla-previene-logo.svg', '/images/logo-alcaldia-horizontal.webp'].map(src => {
      const img = new Image(); img.src = src
      return img.decode().catch(() => undefined)
    })
    const limite = new Promise(resolve => setTimeout(resolve, 3000))
    Promise.race([Promise.all([...logos, document.fonts?.ready]), limite]).then(() => { if (activo) setContenidoListo(true) })
    return () => { activo = false }
  }, [])

  useEffect(() => {
    const anterior = document.title
    document.title = 'Iniciar sesión | Barranquilla Previene'
    return () => { document.title = anterior }
  }, [])

  if (leerSesion()) return <Navigate to="/" replace />

  async function enviar(e: FormEvent) {
    e.preventDefault()
    if (!usuario.trim() || !contrasena) { setError('Ingresa tu usuario y contraseña.'); return }
    setError(''); setCargando(true)
    try {
      await iniciarSesion(usuario.trim(), contrasena)
      navigate('/', { replace: true })
    } catch (err) {
      const estado = isAxiosError(err) ? err.response?.status : undefined
      setError(estado === 400 || estado === 401 || estado === 422 ? 'Usuario o contraseña incorrectos.' : 'No se pudo conectar con el servidor. Inténtalo de nuevo.')
    } finally { setCargando(false) }
  }

  return <div className="login-page">
    <span className="login-blob login-blob-blue" aria-hidden="true" />
    <span className="login-blob login-blob-red" aria-hidden="true" />
    <span className="login-blob login-blob-yellow" aria-hidden="true" />
    <span className="login-blob login-blob-green" aria-hidden="true" />
    <main className="login-wrap">
      <section className="login-card" aria-labelledby="login-titulo">
        <span className="login-logo"><img src="/images/barranquilla-previene-logo.svg" alt="Barranquilla Previene" /></span>
        <h1 id="login-titulo">Iniciar sesión</h1>
        <p className="login-sub">Acceso para funcionarios</p>
        <Skeleton name="login-form" loading={!contenidoListo}>
        <form onSubmit={enviar} noValidate>
          <label className="login-sr" htmlFor="usuario">Nombre de usuario</label>
          <input id="usuario" name="usuario" type="text" autoComplete="username" placeholder="Nombre de usuario" value={usuario} onChange={e => setUsuario(e.target.value)} aria-invalid={!!error} />
          <label className="login-sr" htmlFor="contrasena">Contraseña</label>
          <input id="contrasena" name="contrasena" type="password" autoComplete="current-password" placeholder="Contraseña" value={contrasena} onChange={e => setContrasena(e.target.value)} aria-invalid={!!error} />
          <p className="login-error" role="alert">{error}</p>
          <button type="submit" disabled={cargando}>{cargando ? 'Ingresando…' : 'Entrar'}</button>
        </form>
        </Skeleton>
        <Link className="login-back" to="/">Volver al inicio</Link>
      </section>
      <section className="login-card login-brand"><img src="/images/logo-alcaldia-horizontal.webp" alt="Alcaldía de Barranquilla" /></section>
      <footer className="login-foot">Todos los derechos reservados © Alcaldía de Barranquilla - 2026</footer>
    </main>
  </div>
}
