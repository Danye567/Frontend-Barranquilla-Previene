let workerListo = false

// maplibre-gl se carga bajo demanda para no aumentar el bundle inicial.
export async function cargarMapLibre() {
  const [maplibregl, worker] = await Promise.all([
    import('maplibre-gl'),
    import('maplibre-gl/dist/maplibre-gl-worker.mjs?url'),
    import('maplibre-gl/dist/maplibre-gl.css'),
  ])
  if (!workerListo) {
    // Vite empaqueta la librería en otra carpeta: hay que indicarle dónde está su worker.
    maplibregl.setWorkerUrl(worker.default)
    workerListo = true
  }
  return maplibregl
}
