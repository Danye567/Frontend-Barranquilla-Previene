# Barranquilla Previene: pantallas

Aplicación web de la gestión del riesgo en Barranquilla. Muestra qué zonas e inmuebles están en riesgo por inundación, deslizamiento o incendio de cobertura vegetal, explica por qué y propone qué hacer primero en cada zona.

Este repositorio tiene solo las pantallas. Todos los datos vienen del servidor ([Backend-Barranquilla-Previene](https://github.com/Danye567/Backend-Barranquilla-Previene)). Los datos del reto son sintéticos: los barrios existen, pero los inmuebles, hogares, zonas y eventos son inventados.

## Qué se puede ver

**Vista pública, sin ingresar.** Muestra solo totales por zona o barrio, nunca datos de hogares.

| Ventana | Qué muestra |
|---|---|
| Inicio | Bienvenida, número de emergencias y accesos a las demás ventanas |
| Mapa de zonas | Las zonas de amenaza y los cauces, con vista satelital, la prioridad de cada zona y qué hacer |
| Barrios | Riesgo por barrio, con buscador. Las cifras menores que 5 no se publican |
| Alertas de lluvia | Aviso: todavía no hay datos de lluvia y no se inventan |
| ¿Qué hacer? | Recomendaciones para cada amenaza |

**Panel de la Oficina de Gestión del Riesgo (rol `oficina`).**

| Ventana | Qué muestra |
|---|---|
| Mapa y detalle | Inmuebles coloreados por nivel de riesgo, filtros y la explicación de cada puntaje |
| Plan por zona | Medida, orden de intervención, justificación y simulación |
| Lista priorizada | Inmuebles ordenados por puntaje, con filtros |
| Indicadores y metas | Inmuebles y personas por nivel, población vulnerable y antes y después del plan |
| Modelo y calidad | Cómo se calcula el riesgo y qué datos faltan o no cuadran |

Las pantallas de visitas, carga masiva y funcionario de campo no están hechas. Sus rutas existen en el servidor y se pueden probar en `http://localhost:8000/docs`.

## Requisitos

- Node.js 20.19 o posterior (o 22.12 o posterior).
- El servidor y la base de datos funcionando (ver el `README.md` del backend).
- Conexión a internet para ver el fondo de los mapas.

## Cómo ejecutarlo

1. Clona los dos repositorios uno al lado del otro:

   ```bash
   git clone https://github.com/Danye567/Backend-Barranquilla-Previene backend
   git clone https://github.com/Danye567/Frontend-Barranquilla-Previene frontend
   ```

2. Enciende MySQL en XAMPP y prepara el backend siguiendo su `README.md` y `database/README.md`. En su `.env`, `JWT_SECRET` debe tener al menos 32 caracteres.

3. Enciende el servidor, desde `backend/backend`:

   ```bash
   python -m uvicorn app.main:app --port 8000 --reload
   ```

   Con Python 3.14 funciona; con Python 3.12 el servidor no arranca por ahora.

4. Solo la primera vez:
   - Crea el usuario de oficina, desde `backend/backend`: `python -m app.utils.create_admin`.
   - Entra a `http://localhost:8000/docs`, inicia sesión con `POST /api/login` y ejecuta `POST /api/riesgos/calcular` y después `POST /api/plan/generar`.

5. Enciende las pantallas, desde `frontend/BARRANQUILLA-PREVIENE/frontend`:

   ```bash
   npm install
   npm run dev
   ```

6. Abre `http://localhost:5173`. El ingreso de funcionarios está en el botón **Iniciar sesión**.

No se incluyen usuarios ni contraseñas: cada instalación crea los suyos.

## Conexión con el servidor y privacidad

- En desarrollo, Vite envía las peticiones a `/api` hacia `http://127.0.0.1:8000` (ver `vite.config.ts`). Para usar otra dirección se define `VITE_API_URL`. Las variables `VITE_` se ven desde el navegador, así que nunca llevan claves.
- La sesión es un JWT en una cookie HttpOnly. El navegador guarda solo el nombre, el usuario y el rol para mostrarlos.
- El servidor revisa el rol en cada petición. Ocultar un dato en la pantalla no lo protege.
- El frontend no lleva datos de inmuebles ni de hogares.

## Tecnologías

React 19, TypeScript, Vite, React Router, Axios, MapLibre GL (mapas base de OpenFreeMap y OpenStreetMap), lucide-react y boneyard-js (esqueleto de carga del ingreso).

## Estructura

```text
src/
├── modules/
│   ├── publico/         Vista pública y banner
│   ├── auth/            Ingreso y sesión
│   ├── dashboard/       Encabezado, menú y pie
│   ├── funcionario/     Panel de la oficina
│   ├── planificacion/   Plan por zona
│   └── mapa3d/          Carga de MapLibre
├── services/api.ts      Conexión con la API
└── shared/              Sesión y tipos comunes
```

## Comandos

| Comando | Qué hace |
|---|---|
| `npm run dev` | Abre las pantallas en modo desarrollo |
| `npm run build` | Revisa los tipos y genera la versión final en `dist/` |
| `npm run preview` | Muestra la versión generada, también con el envío de `/api` al servidor |
| `npm run lint` | Revisa el estilo del código |
