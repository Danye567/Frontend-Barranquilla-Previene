// Página "¿Qué hacer?" con la línea de diseño de las piezas de la campaña.
import { BriefcaseMedical, Phone } from 'lucide-react'
import './QueHacer.css'

type Tema = { clave: string; titulo: string; pasos: string[] }

// Isotipo de la marca. En fondos oscuros la "P" va en blanco.
function Marca({ color }: { color: string }) {
  return <div className="qh-marca" style={{ color }}>
    <svg viewBox="40 32 176 192" aria-hidden="true">
      <path fill="currentColor" fillRule="evenodd" d="M44 32H132A52 52 0 0 1 132 136H96V224H44ZM130 64A20 20 0 1 0 130 104A20 20 0 1 0 130 64Z" />
      <circle cx="130" cy="84" r="20" fill="#13A34A" />
      <path fill={color === '#fff' ? '#FFC41F' : 'currentColor'} d="M108 148H174A38 38 0 0 1 174 224H108Z" />
    </svg>
    <span>Barranquilla<b>previene</b></span>
  </div>
}

export default function QueHacer({ temas }: { temas: Tema[] }) {
  return <div className="qh">
    <div className="qh-portada">
      <section className="qh-pieza qh-oscura">
        <span className="qh-etiqueta">Recomendación</span>
        <h2>Antes de que llueva, limpia tu desagüe</h2>
        <Marca color="#fff" />
      </section>
      <section className="qh-pieza qh-amarilla">
        <h2>¿Ya tienes tu kit de emergencia?</h2>
        <BriefcaseMedical size={72} strokeWidth={1.8} aria-hidden="true" />
        <p>Ten a la mano documentos, medicinas y objetos de valor, en un lugar alto.</p>
      </section>
      <section className="qh-aviso">
        <header><span>Cuando llueva</span><h2>Lluvias fuertes</h2></header>
        <div>
          <h3>Qué hacer</h3>
          <ol>
            <li>No cruces arroyos.</li>
            <li>Desconecta aparatos si entra agua.</li>
            <li>Emergencias: <a href="tel:123">123</a>.</li>
          </ol>
          <Marca color="#14283A" />
        </div>
      </section>
    </div>

    <h2 className="qh-titulo">Según la amenaza de tu zona</h2>
    <div className="qh-temas">{temas.map(t => <section key={t.clave} className={`qh-tema qh-${t.clave}`}>
      <header><h3>{t.titulo}</h3></header>
      <ol>{t.pasos.map(p => <li key={p}>{p}</li>)}</ol>
    </section>)}</div>

    <a className="qh-emergencia" href="tel:123"><Phone size={22} aria-hidden="true" /><span>En una emergencia llama a la línea</span><b>123</b></a>
  </div>
}
