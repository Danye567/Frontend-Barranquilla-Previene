// Qué hacer ante cada amenaza, en dos momentos: antes de la alerta y cuando hay alerta.
// Es la única fuente de estos consejos: la usan la ventana Alertas, el mapa público y la ficha
// para la familia (por medio de QUEHACER). Los textos son los mismos que tenía "¿Qué hacer?".

export type AmenazaAccion = 'inundacion' | 'deslizamiento' | 'incendio_forestal'
export type Acciones = { antes: string[]; alerta: string[] }

export const ACCIONES: Record<AmenazaAccion, Acciones> = {
  inundacion: {
    antes: [
      'Conozca la ruta de evacuación y el punto de encuentro de su barrio.',
      'Mantenga documentos, medicinas y objetos de valor en un lugar alto.',
      'Mantenga limpio el frente de su vivienda: sin basura que tape sumideros o caños.',
    ],
    alerta: [
      'Con lluvia fuerte aléjese del cauce y no cruce corrientes de agua.',
      'En emergencia llame a la línea 123.',
    ],
  },
  deslizamiento: {
    antes: [
      'Revise grietas nuevas en pisos, paredes o el terreno y repórtelas.',
      'No excave, corte ni sobrecargue la ladera; desvíe las aguas lluvias lejos del talud.',
      'Conozca la ruta de evacuación y el punto de encuentro.',
    ],
    alerta: [
      'Si ve agua turbia, árboles inclinados o escucha ruidos del terreno, evacúe de inmediato.',
      'En emergencia llame a la línea 123.',
    ],
  },
  incendio_forestal: {
    antes: [
      'No haga quemas ni arroje colillas o vidrios en lotes con vegetación.',
      'Mantenga limpio el lote y el contorno de la vivienda de maleza seca.',
    ],
    alerta: [
      'Conozca la ruta de salida; evite zonas con humo.',
      'Reporte focos de fuego de inmediato.',
      'En emergencia llame a la línea 123 (Bomberos).',
    ],
  },
}

// Lista simple (antes y luego cuando hay alerta), para la ficha y el mapa público.
export const QUEHACER: Record<AmenazaAccion, string[]> = {
  inundacion: [...ACCIONES.inundacion.antes, ...ACCIONES.inundacion.alerta],
  deslizamiento: [...ACCIONES.deslizamiento.antes, ...ACCIONES.deslizamiento.alerta],
  incendio_forestal: [...ACCIONES.incendio_forestal.antes, ...ACCIONES.incendio_forestal.alerta],
}
