import './banner.css'

// Banner con el texto como HTML (la imagen de fondo ya no lleva letras).
export default function Banner({ href, etiqueta, className = '' }: { href: string; etiqueta: string; className?: string }) {
  return <a className={`hero-banner ${className}`} href={href} aria-label={etiqueta}>
    <img className="hero-panel-image" src="/images/Banner.jpeg" alt="" />
    <div className="hero-texto">
      <p className="hero-titulo">Sistema de prevención<br />y control de desastres</p>
      <p className="hero-subtitulo">Prevenir hoy, <em>proteger</em> el mañana</p>
    </div>
  </a>
}
