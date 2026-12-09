import axios from 'axios'

// Ruta base de la API (POST /api/login, etc.). Se puede cambiar con VITE_API_URL.
export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? '/api',
  withCredentials: true,
})
