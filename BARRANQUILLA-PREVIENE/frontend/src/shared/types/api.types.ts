// Forma de todas las respuestas del servidor: el contenido viene en "data" y, a veces,
// información adicional en "meta".
export interface Respuesta<T, M = Record<string, unknown>> {
  data: T
  meta?: M
}
