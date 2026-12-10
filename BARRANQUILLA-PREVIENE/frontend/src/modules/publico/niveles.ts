export type Nivel = 'critico' | 'alto' | 'medio' | 'bajo'
// [etiqueta, color]
export const NIV: Record<Nivel, [string, string]> = { critico: ['Crítico', '#b3261e'], alto: ['Alto', '#d9680b'], medio: ['Medio', '#e0b400'], bajo: ['Bajo', '#2f855a'] }
export const NIVS: Nivel[] = ['critico', 'alto', 'medio', 'bajo']
