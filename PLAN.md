# Barranquilla Previene: plan del equipo

Este archivo tiene las reglas, los requerimientos y el orden de trabajo del proyecto. Es igual para los cuatro integrantes. Si algo se decidió por WhatsApp pero no está aquí, todavía no es una decisión oficial.

**Entrega:** jueves 10 de diciembre de 2026, 3:00 p. m., en DoraHacks. Nuestra meta es tener la versión final subida a las 2:00 p. m.

## Índice

1. [Qué construimos](#1-qué-construimos)
2. [Requerimientos](#2-requerimientos)
3. [Equipo y responsables](#3-equipo-y-responsables)
4. [Tecnologías y carpetas](#4-tecnologías-y-carpetas)
5. [Orden de trabajo](#5-orden-de-trabajo)
6. [Cómo trabajamos con Git](#6-cómo-trabajamos-con-git)
7. [Contraseñas y archivo .env](#7-contraseñas-y-archivo-env)
8. [Reglas del código y uso de IA](#8-reglas-del-código-y-uso-de-ia)
9. [Cálculo del riesgo](#9-cálculo-del-riesgo)
10. [Nombres de los campos](#10-nombres-de-los-campos)
11. [Rutas de la API](#11-rutas-de-la-api)
12. [Decisiones pendientes](#12-decisiones-pendientes)

## 1. Qué construimos

Una página web que muestra qué casas de Barranquilla están en riesgo, explica por qué y propone qué hacer primero en cada zona.

La ciudad no puede atender todo al mismo tiempo. El sistema le ayuda a decidir **dónde intervenir, con qué medida y en qué orden**, antes del desastre. Cubre tres amenazas: inundación, deslizamiento e incendio de cobertura vegetal.

El sistema hace cuatro cosas:

1. Recibe los datos de inmuebles, hogares y zonas, y los limpia.
2. Calcula el riesgo de cada inmueble, de 0 a 100, y explica el resultado.
3. Arma un plan por zona, con una medida y un orden de intervención.
4. Simula el plan y estima cuántos inmuebles críticos bajarían de nivel.

**Nuestro diferencial:** detectamos datos que faltan o que no cuadran, incluso los que el reto no menciona, y los convertimos en visitas para un funcionario. El sistema nunca inventa un dato.

## 2. Requerimientos

### Obligatorios

| # | Requerimiento | Qué debe cumplir |
|---|---|---|
| R1 | Cargar y limpiar datos | Corrige duplicados, coordenadas invertidas y barrios inconsistentes. Los vacíos se marcan |
| R2 | Mapa interactivo | Muestra zonas de amenaza, cauces e inmuebles coloreados por nivel de riesgo |
| R3 | Modelo de riesgo | Da un puntaje de 0 a 100 y un nivel por inmueble: crítico, alto, medio o bajo |
| R4 | Lista priorizada | Se filtra por localidad, barrio, zona y tipo de amenaza |
| R5 | Explicación por inmueble | Dice qué variables subieron el puntaje |
| R6 | Plan por zona | Muestra medida, inmuebles y personas que cubre, orden y regla que lo justifica |
| R7 | Indicadores y metas | Inmuebles y personas por nivel; menores de 5 años, adultos mayores y personas con discapacidad en riesgo crítico; críticos que bajarían de nivel con el plan |
| R8 | Privacidad y roles | La vista pública solo muestra totales por zona o barrio, nunca datos de hogares |

Un mensaje dirigido a un hogar solo se envía si ese hogar tiene `acepta_notificaciones` en verdadero.

### Adicionales que queremos

- Gestión de visitas: la oficina asigna y el funcionario de campo actualiza los datos desde su celular.
- Carga masiva de archivos, con revisión de errores antes de guardar.
- Bonus: ficha imprimible para la familia.

### Fuera de alcance

Imágenes satelitales o de drones, integración real con sistemas de la Alcaldía, y datos personales o teléfonos reales.

### Perfiles

| Perfil | Valor de `rol` | Qué puede hacer |
|---|---|---|
| Consulta pública | No ingresa | Ver totales por zona |
| Oficina de Gestión del Riesgo | `oficina` | Ver todo, cargar datos y asignar visitas |
| Funcionario de campo | `campo` | Ver y actualizar solo las visitas que tiene asignadas |

### Cómo nos califican

| Criterio | Peso |
|---|---|
| Impacto en la prevención y en poblaciones vulnerables | 25 % |
| Uso de datos y calidad técnica | 25 % |
| Calidad del plan de prevención | 15 % |
| Viabilidad para la administración | 15 % |
| Interoperabilidad y escalabilidad | 10 % |
| Privacidad y protección de datos | 10 % |
| Bonus | Hasta 5 puntos |

### Qué entregamos

| Entregable | Responsable |
|---|---|
| Prototipo funcional, con instrucciones para ejecutarlo en el `README.md` | Todos; el README, quien tome la parte B del servidor |
| Modelo de riesgo y archivo de resultados | Anthony |
| Plan por zona | Anthony |
| Documento de integración, máximo 3 páginas | Anthony, con aportes de Isaac y José |
| Pitch de 5 minutos con demo, más 2 minutos de preguntas | Anthony presenta, Danielis maneja la demo |
| Proyecto en DoraHacks, con los cuatro registrados | Danielis |

## 3. Equipo y responsables

Cada área tiene un responsable. Los demás pueden ayudar, pero esa persona responde por que quede terminada.

| Responsable | Área | Carpetas |
|---|---|---|
| Anthony | Base de datos, cálculo del riesgo, plan y simulación | `database/` y los archivos de cálculo en `backend/` |
| Danielis (líder) | Diseño y pantallas | `frontend/` |
| Isaac o José | Servidor, parte A: mapa, ficha, plan, indicadores y alertas | `backend/` |
| Isaac o José | Servidor, parte B: ingreso, perfiles, visitas, carga masiva y pruebas con Postman | `backend/` |

**Antes de modificar un archivo de otra área, avisa a su responsable.**

## 4. Tecnologías y carpetas

| Parte | Tecnología |
|---|---|
| Pantallas | React con TypeScript, Vite y React Router |
| Mapa | Leaflet con OpenStreetMap |
| Servidor | Python con FastAPI (ver [decisiones pendientes](#12-decisiones-pendientes)) |
| Base de datos | MySQL/MariaDB con XAMPP |
| Pruebas de la API | Postman |

```text
barranquilla-previene/
├── PLAN.md            Este archivo
├── CLAUDE.md          Instrucciones para Claude Code
├── README.md          Cómo instalar y ejecutar el proyecto
├── .gitignore         Lo que Git no debe subir
├── database/          Archivos SQL y datos del reto
├── backend/           Servidor, API y cálculos
│   ├── .env.example   Plantilla de configuración; sí se sube
│   └── .env           Configuración de cada uno; no se sube
├── frontend/          Pantallas en React
└── docs/              Fundamentos, modelo e integración
```

La carpeta `frontend/` la crea Danielis con Vite. El `README.md` se agrega cuando el servidor y las pantallas ya se puedan ejecutar.

La demo se prepara en local. Publicarla en internet queda para el final, si sobra tiempo.

## 5. Orden de trabajo

Una tarea se puede empezar cuando ya está listo lo que aparece en "Necesita". Está terminada solo cuando cumple "Listo cuando". "Ya casi" no cuenta.

Marca la casilla con `[x]` en el mismo pull request que termina la tarea.

### Etapa 1. Preparar (martes 8)

- [ ] **1. Repositorio** · Danielis lo crea e invita al equipo; Anthony sube el plan y la configuración
  - Necesita: nada
  - Listo cuando: los cuatro lo clonaron y cada uno subió una rama de prueba
- [ ] **2. Base de datos en el repositorio** · Anthony
  - Necesita: 1
  - Listo cuando: otro integrante crea la base y los 13 totales de `06_comprobacion.sql` le coinciden
- [ ] **3. Cerrar el modelo de riesgo** · Anthony propone, todos aprueban
  - Necesita: nada
  - Listo cuando: cada valor y cada peso está escrito con su razón, y se puede calcular una casa a mano
- [ ] **4. Servidor encendido** · Isaac y José
  - Necesita: 1, 2 y la decisión del lenguaje
  - Listo cuando: una ruta de prueba responde con un dato leído de MySQL
- [ ] **5. Proyecto de pantallas** · Danielis
  - Necesita: 1
  - Listo cuando: los demás lo descargan y lo abren en su computador
- [ ] **6. Acordar los ejemplos de la API** · Isaac, José y Danielis
  - Necesita: las secciones 10 y 11 de este plan
  - Listo cuando: hay un JSON de ejemplo por ruta y las pantallas pueden avanzar con datos de prueba

### Etapa 2. Conectar (miércoles, primera meta del día)

- [ ] **7. Una casa de punta a punta** · Todos
  - Necesita: 2, 4 y 5
  - Listo cuando: la casa INM-00002 sale de MySQL, pasa por el servidor y se ve en la pantalla

### Etapa 3. Construir lo central (miércoles)

- [ ] **8. Calcular el riesgo** · Anthony
  - Necesita: 2, 3 y la decisión del lenguaje
  - Listo cuando: tres casas dan lo mismo que a mano, y los 910 inmuebles tienen puntaje, nivel, posición y explicación
- [ ] **9. Mapa, lista y ficha** · Danielis y servidor parte A
  - Necesita: 6 para empezar, 8 para terminar
  - Listo cuando: se filtra, se abre una casa y se entiende su puntaje
- [ ] **10. Plan y simulación** · Anthony y servidor parte A
  - Necesita: 8
  - Listo cuando: las 14 zonas tienen medida, orden y justificación, y se sabe cuántos críticos bajan de nivel
- [ ] **11. Ingreso, roles y vista pública** · Servidor parte B y Danielis
  - Necesita: 4 para empezar, 8 para los totales
  - Listo cuando: sin ingresar no se obtiene ningún dato de hogares, ni siquiera llamando a la API directamente
- [ ] **12. Indicadores** · Servidor parte A y Danielis
  - Necesita: 8 y 10
  - Listo cuando: los totales coinciden con los de la base de datos

### Etapa 4. Completar (miércoles en la noche)

- [ ] **13. Calidad de datos y visitas** · Servidor parte B y Danielis
  - Necesita: 8 y 11
  - Listo cuando: se asigna una visita, se guarda el dato y cambia el puntaje
- [ ] **14. Carga masiva** · Servidor parte B y Danielis
  - Necesita: 11
  - Listo cuando: muestra los errores del archivo antes de guardar
- [ ] **15. Bonus: ficha para la familia** · Danielis
  - Necesita: 9
  - Listo cuando: funciona en la demo

### Etapa 5. Entregar (jueves)

- [ ] **16. Documentos y pitch** · Según la tabla de entregables
  - Se empieza el miércoles
  - Listo cuando: todo está en DoraHacks y el pitch se ensayó completo

### Metas por hora

| Momento | Debe estar funcionando |
|---|---|
| Miércoles 1:00 p. m. | Datos en MySQL y riesgo calculado |
| Miércoles 5:00 p. m. | Mapa con datos reales y ficha |
| Miércoles 9:00 p. m. | Plan por zona y simulación |
| Miércoles en la noche | Roles, indicadores y calidad de datos |
| Jueves 10:00 a. m. | **No entra nada nuevo:** solo errores y documentos |
| Jueves 12:00 m. | Primera entrega completa en DoraHacks |
| Jueves 2:00 p. m. | Versión final subida y pitch ensayado |

### Si nos atrasamos

Se recorta en este orden: publicar en internet, bonus, gráficos, filtros secundarios y gestión de visitas.

**No se recorta:** mapa, explicación del puntaje, plan, simulación ni separación de roles.

## 6. Cómo trabajamos con Git

Cada uno usa su propia cuenta de GitHub. Nadie comparte su contraseña.

### Reglas

1. `main` es la versión oficial y siempre debe funcionar.
2. Después de la configuración inicial, nadie sube cambios directamente a `main`.
3. Cada tarea se hace en una rama propia.
4. Los cambios entran a `main` por pull request, y otra persona los revisa.
5. Se unen cambios cada 3 o 4 horas, aunque sean pequeños.
6. Nadie usa `git push --force`.

### Nombres de las ramas

Se escribe el área, una barra y la tarea: `datos/alertas`, `backend/login`, `frontend/mapa`, `docs/integracion`.

### El ciclo de cada tarea

```bash
# 1. Descargar la versión oficial
git switch main
git pull

# 2. Crear la rama de la tarea
git switch -c frontend/mapa

# 3. Trabajar y guardar avances
git status
git add frontend
git commit -m "Agrega el mapa con las zonas"

# 4. Subir la rama
git push -u origin frontend/mapa
```

Después se abre el pull request en GitHub, se avisa por WhatsApp y otra persona lo revisa y lo une. Al final, todos vuelven a hacer `git switch main` y `git pull`.

### Si `main` cambió mientras trabajabas

Guarda tus cambios con un commit y, desde tu rama, ejecuta:

```bash
git fetch origin
git merge origin/main
```

Si aparece un conflicto, no borres el código del otro. Llama a quien escribió esa parte y lo resuelven juntos.

### Qué revisa la otra persona

- El proyecto sigue abriendo.
- La tarea cumple su "Listo cuando".
- No se subió ningún `.env` ni contraseña.
- No se cambiaron archivos que no tienen que ver con la tarea.

## 7. Contraseñas y archivo .env

El archivo `.env` guarda la configuración de **cada computador**: usuario, contraseña y claves. Git lo ignora y nunca se sube.

El archivo `.env.example` es la plantilla. Sí se sube y solo lleva valores de ejemplo.

```bash
# Desde la carpeta principal del proyecto, en Git Bash
cp backend/.env.example backend/.env
```

Luego cada uno abre `backend/.env` y pone sus datos.

- Si agregas una variable a tu `.env`, agrégala también a `.env.example` sin el valor real, y avisa.
- Las claves van solo en el servidor. Todo lo que está en `frontend/` lo puede ver cualquiera desde el navegador, incluidas las variables que empiezan por `VITE_`.
- Si una clave se sube por error, hay que cambiarla. Borrarla en otro commit no basta, porque queda en el historial.

## 8. Reglas del código y uso de IA

- Los nombres de los campos salen de la [sección 10](#10-nombres-de-los-campos). Nadie inventa un nombre distinto.
- El cálculo del riesgo vive en un solo archivo. La simulación usa esas mismas funciones.
- Los valores y pesos van en un archivo de configuración, separados de la lógica.
- Las consultas SQL usan parámetros. Nunca se arman pegando texto que escribió el usuario.
- Las contraseñas se guardan con hash (Argon2 o bcrypt).
- La sesión usa un JWT que vence, en una cookie HttpOnly.
- El servidor revisa el perfil en cada petición. Ocultar un dato en la pantalla no lo protege.
- Los cambios a las tablas se hacen con un archivo SQL nuevo y numerado en `database/`, no solo en phpMyAdmin.

### Uso de IA

- Se puede usar, pero quien sube un código debe poder explicárselo al jurado.
- La IA debe leer este archivo antes de empezar. Claude Code lo carga por medio de `CLAUDE.md`. En otra herramienta, adjunta `PLAN.md`.
- Pide una tarea a la vez y revisa qué archivos cambió antes del commit.
- No le pases tu archivo `.env`.

### Cómo se cambia este plan

1. Se propone el cambio en el grupo.
2. Si el equipo lo aprueba, alguien edita `PLAN.md` en una rama y abre un pull request.
3. Cuando se une, avisa para que todos hagan `git pull`.

## 9. Cálculo del riesgo

```text
Riesgo = Amenaza × (w1 × Vulnerabilidad física + w2 × Vulnerabilidad social) × Exposición
```

La amenaza y la exposición van de 0 a 1. Las vulnerabilidades van de 0 a 100. `w1` y `w2` suman 1, así que el resultado queda entre 0 y 100.

| Componente | Pregunta | Datos |
|---|---|---|
| Amenaza | ¿Qué tan peligroso es el lugar? | Tipo y nivel, distancia al cauce o a la vegetación, pendiente |
| Vulnerabilidad física | ¿Qué tan frágil es la casa? | Material, estado, ocupación, alcantarillado, eventos previos |
| Vulnerabilidad social | ¿Qué tan frágil es la familia? | Menores de 5, adultos mayores, discapacidad, SISBÉN, tenencia |
| Exposición | ¿Cuántas personas y bienes hay? | Número de personas y uso del inmueble |

### Reglas ya acordadas

- **No se inventan datos.** Lo que falta queda vacío y genera una alerta para pedir visita.
- Si falta un dato, su peso se reparte entre los que sí existen y el puntaje se marca como `incompleto`. Nunca se cuenta como cero.
- Los locales comerciales sin residentes también tienen riesgo, con menor exposición que una vivienda habitada. Su vulnerabilidad social no aplica.
- Las inconsistencias se marcan, no se borran.

### Medidas del plan (borrador)

| Medida | Cuándo se recomienda | Qué cambia al simularla |
|---|---|---|
| `reubicar` | Amenaza alta, casa en mal estado y una obra no bastaría | La exposición pasa a 0 |
| `mitigar` | Riesgo alto que baja con una obra o un mejoramiento | Baja la amenaza o la vulnerabilidad física |
| `vigilar` | Construcciones nuevas u ocupación informal | Por definir |
| `comunicar` | Riesgo medio o bajo, y como apoyo a las demás | Por definir |

### Datos de referencia

Si a alguien no le dan estos totales, su base de datos no está bien creada.

| Dato | Total |
|---|---|
| Zonas | 14 |
| Inmuebles, sin duplicados | 910 |
| Hogares | 1.220 |
| Personas | 4.560 |
| Eventos | 140 |
| Alertas de calidad | 187 |

Los datos son sintéticos: los barrios existen, pero los inmuebles, hogares, zonas y eventos son inventados.

## 10. Nombres de los campos

Las pantallas, el servidor y la base de datos usan los mismos nombres: en minúscula, sin tildes y con guion bajo. En la pantalla se puede mostrar un texto más claro, como "Estado de la casa".

Si necesitas un campo nuevo, primero se agrega aquí.

### Campos por pantalla

| Pantalla | Campos |
|---|---|
| Consulta pública | `id_zona`, `nombre_zona`, `tipo_amenaza`, `localidad`, `total_inmuebles`, `total_personas`, `total_criticos` |
| Ingreso | `usuario`, `contrasena`, `rol`. La base solo guarda `contrasena_hash` |
| Mapa y ficha: ubicación | `id_inmueble`, `direccion_aprox`, `barrio`, `localidad`, `latitud`, `longitud`, `id_zona` |
| Mapa y ficha: amenaza | `tipo_amenaza`, `nivel_amenaza`, `distancia_cauce_m`, `distancia_vegetacion_m`, `pendiente_terreno_pct` |
| Mapa y ficha: casa | `uso`, `tipo_ocupacion`, `material_predominante`, `estado_estructural`, `tiene_alcantarillado`, `tiene_muro_contencion` |
| Mapa y ficha: personas | `num_personas`, `menores_5`, `adultos_mayores`, `personas_discapacidad` |
| Mapa y ficha: resultado | `amenaza`, `vulnerabilidad_fisica`, `vulnerabilidad_social`, `exposicion`, `puntaje`, `nivel`, `posicion`, `incompleto`, `explicacion` |
| Plan por zona | `orden`, `medida`, `justificacion`, `total_inmuebles`, `total_personas`, `criticos_antes`, `criticos_despues`, `personas_antes`, `personas_despues` |
| Indicadores | `nivel`, `total_inmuebles`, `total_personas`, `menores_5`, `adultos_mayores`, `personas_discapacidad`, `criticos_antes`, `criticos_despues` |
| Calidad de datos | `id_alerta`, `id_inmueble`, `id_hogar`, `tipo_alerta`, `descripcion`, `accion`, `estado_alerta`, `puntaje`, `nivel` |
| Visitas: tarea | `id_visita`, `id_inmueble`, `id_usuario`, `motivo`, `fecha_limite`, `estado_visita`, `fecha_cierre` |
| Visitas: datos de la casa | `material_predominante`, `estado_estructural`, `tiene_alcantarillado` |
| Visitas: datos de cada hogar | `num_personas`, `menores_5`, `adultos_mayores`, `personas_discapacidad`, `acepta_notificaciones` |
| Carga masiva | `tipo_archivo`, `filas_leidas`, `filas_validas`, `errores` |

En una visita, las personas se registran por hogar. El sistema suma los hogares y actualiza los totales del inmueble.

### Opciones permitidas

Se escriben exactamente así en la base de datos.

| Campo | Opciones |
|---|---|
| `tipo_amenaza` | `inundacion`, `deslizamiento`, `incendio_forestal` |
| `nivel_amenaza` | `alta`, `media`, `baja` |
| `uso` | `Residencial`, `Mixto`, `Comercial` |
| `tipo_ocupacion` | `Formal`, `Informal` |
| `material_predominante` | `Bloque/concreto`, `Bahareque`, `Madera`, `Materiales recuperados`, `Mixto`, o vacío |
| `estado_estructural` | `Bueno`, `Regular`, `Malo`, o vacío |
| `nivel` | `critico`, `alto`, `medio`, `bajo` |
| `medida` | `mitigar`, `reubicar`, `vigilar`, `comunicar` |
| `estado_visita` | `asignada`, `en_proceso`, `completada` |
| `estado_alerta` | `pendiente`, `resuelta` |
| `rol` | `oficina`, `campo` |

No confundir `nivel_amenaza`, que describe el lugar y viene en los datos, con `nivel`, que es el riesgo que calcula el sistema.

### Tablas

`zonas`, `inmuebles`, `hogares`, `eventos`, `usuarios`, `resultados_riesgo`, `plan_zonas`, `alertas_calidad`, `visitas` e `historial_cambios`.

Los polígonos de las zonas y los cauces no están en la base. Se leen de `zonas_amenaza.geojson`.

## 11. Rutas de la API

| Ruta | Quién puede usarla | Qué hace |
|---|---|---|
| `GET /api/publico/zonas` | Cualquiera | Zonas en GeoJSON con totales |
| `POST /api/login` | Cualquiera | Inicia la sesión |
| `GET /api/inmuebles` | `oficina` | Lista priorizada, con filtros |
| `GET /api/inmuebles/{id}` | `oficina` | Ficha y explicación del puntaje |
| `GET /api/plan` | `oficina` | Plan por zona |
| `GET /api/plan/simulacion` | `oficina` | Críticos y personas, antes y después |
| `GET /api/indicadores` | `oficina` | Totales por nivel y población vulnerable |
| `GET /api/alertas` | `oficina` | Inconsistencias y datos faltantes |
| `GET /api/resultados.csv` | `oficina` | Archivo de resultados que pide el reto |
| `GET /api/visitas` | `oficina` | Lista de visitas |
| `POST /api/visitas` | `oficina` | Crea y asigna una visita |
| `GET /api/mis-visitas` | `campo` | Solo las visitas de ese funcionario |
| `PUT /api/visitas/{id}` | `campo`, si la tiene asignada | Guarda la visita y devuelve el puntaje nuevo |
| `POST /api/cargas` | `oficina` | Revisa el archivo y guarda solo al confirmar |

## 12. Decisiones pendientes

Cuando se resuelva una, se marca y se actualiza la sección correspondiente.

- [ ] **Lenguaje del servidor.** Por ahora es Python. La alternativa es Node con Express, que Isaac y José ya conocen. Se decide antes de escribir el servidor y bloquea las tareas 4 y 8.
- [ ] **Reparto del servidor.** Qué parte toma Isaac y cuál toma José.
- [ ] **Valores del modelo.** Valor de cada categoría, pesos, `w1` y `w2`, tabla de exposición y puntajes que separan los niveles.
- [ ] **Muro de contención.** Si cuenta en la amenaza o en la vulnerabilidad física. Solo puede contarse una vez.
- [ ] **Reglas finales de las medidas** y orden de las zonas.
- [ ] **Código previo de Danielis.** Si se reutiliza algo de su aplicación, confirmar que se permite y declarar qué parte ya existía.
