# Juan Daniel · Entender y defender CODED Stars Hub

**Guía de estudio, no libreto de memoria.** Objetivo: poder enseñar el Hub, abrir el archivo correspondiente, seguir una operación y explicar por qué existe cada parte. Usa una cuenta ficticia y la Revisión beta. No abras configuraciones privadas ni bases reales al mostrar el código.

## 1. Dibuja primero la arquitectura

```text
 Navegador (HTML + CSS + JS / React y TypeScript)
       |  petición HTTP con sesión y datos mínimos
       v
 Next.js en Vercel: proxy.ts y app/api/.../route.ts
       |  Clerk -> identidad; auth.ts / user-directory -> rol y alcance
       v
 Reglas de dominio (lib/store.ts, lib/*-store.ts)
       |  transacciones / filtros / validación
       v
 PostgreSQL en Neon: tablas y esquemas separados
       |
       +-- JSON permitido -> React -> estado visible
       +-- avisos internos (push únicamente con consentimiento y habilitación)
```

Ejemplo JDP: un anfitrión entrega datos de calendario; coordinación publica; varios Stars solicitan; coordinación selecciona manualmente; la base solo admite un confirmado; después se registra si pudo intervenir. No hay algoritmo que elija al Star. El enlace de Zoom se devuelve solo a los perfiles autorizados en esa reunión.

Pregúntate: **¿Qué dato entra? ¿Quién puede ejecutar la acción? ¿Qué cambia en base? ¿Qué respuesta obtiene cada perfil? ¿Qué ocurre si falla?** Con esa secuencia puedes explicar cualquier módulo.

## 2. Lenguaje, interfaz y servidor

### HTML
- **Qué es y por qué:** estructura semántica de una página. Navegadores y lectores de pantalla entienden títulos, formularios, botones y navegación sin depender del dibujo.
- **Dónde:** `app/layout.tsx` define el documento, `app/page.tsx` renderiza `<main id="main-content">`, `app/components/Dialog.tsx` usa `<dialog>` con nombre accesible.
- **Cómo / problema:** un `button` permite teclado y acción; `label` comunica qué se debe introducir; un encabezado indica jerarquía. Un enlace sirve para navegar, no para fingir una acción.
- **Límite:** HTML por sí solo no guarda una reunión ni verifica permisos. El DOM puede manipularse desde el navegador.
- **Pregunta:** ¿Por qué usar un diálogo nativo en lugar de un div?
- **Explicación propia:** abre la lupa, pulsa Escape, observa foco: el diálogo ofrece semántica modal; React maneja apertura/cierre y el navegador limita el foco. No sustituye la validación del servidor.

### CSS
- **Qué es y por qué:** reglas de tipografía, tamaño, color, disposición y adaptación. Separa presentación de las reglas que guardan datos.
- **Dónde:** `app/access.css`, `app/core.css`, `app/workspace-style.ts`, `app/home-excellence.css`, `app/excellence-shared.css`; CSS de Academy y módulos.
- **Cómo / problema:** media queries, grid/flex, variables, unidades adaptables y foco. La separación del acceso evita cargar estilos de todo el dashboard para iniciar sesión. `prefers-reduced-motion` reduce animaciones; áreas seguras dejan espacio a la interfaz del sistema.
- **Límite:** ocultar un botón no impide llamar a una API; contraste y responsive requieren pruebas, no solo una media query.
- **Pregunta:** ¿Qué originó espacios enormes/celdas apretadas y cómo evitarlo?
- **Explicación:** inspecciona la cuadrícula de tarjetas a 320 px y a 1440 px; define columnas según espacio y permite que contenidos se envuelvan, en vez de asignar anchos fijos.

### JavaScript
- **Qué es y por qué:** lenguaje ejecutable para comportamiento del navegador y del servidor Node. Se usa para interacción y procesamiento asíncrono.
- **Dónde:** `public/hub-worker.js`, `lib/hub-client.ts`, componentes React. Todos los TS/TSX se transforman en JS.
- **Cómo / problema:** `fetch` envía una petición; `await` espera respuesta mientras el navegador sigue disponible. Un listener responde a cambio de hash. El Service Worker escucha eventos de red.
- **Límite:** ruido de red, errores y carreras; no puedes asumir que una petición tuvo éxito cuando falla la conexión.
- **Pregunta:** ¿Qué ocurre al solicitar una JDP cuando se pierde conexión?
- **Explicación:** el cliente debe recibir confirmación del servidor; si falla, muestra error y vuelve a consultar, no crea una inscripción imaginaria.

### TypeScript
- **Qué es y por qué:** JavaScript con tipos verificados antes de ejecutar. Reduce errores al modificar contratos y componentes.
- **Dónde:** `lib/types.ts` (Meeting, Registration, User), `lib/home-context.ts` (HomeContext), `lib/institutional-report.ts`; `pnpm typecheck`.
- **Cómo / problema:** `Role = 'star'|'host'|'admin'` permite que el compilador detecte ramas imposibles. Una unión discriminada hace que solo admin use `tasks` y Star use `items` del inicio.
- **Límite:** los tipos se borran al compilar; JSON de una petición no se vuelve válido porque se escriba `as Meeting`. Hay que validar en runtime.
- **Pregunta:** ¿Por qué no basta con definir tipo de reunión?
- **Explicación:** muestra `meeting-draft.ts`: los valores llegan como datos desconocidos; se verifican formato, longitud, fecha y enlace antes de guardar.

### React
- **Qué es y por qué:** biblioteca de componentes que vuelve a representar la interfaz cuando cambian props o estado, sin recargar toda página.
- **Dónde:** `app/components/StarExperience.tsx`, `StaffHome.tsx`, `HubMenu.tsx`, `HubQuickStart.tsx`.
- **Cómo / problema:** `useState` conserva estado local; `useEffect` sincroniza estado con APIs o almacenamiento; props pasan datos autorizados a una tarjeta reutilizable. En Home se espera contexto de Academia sin bloquear la agenda principal.
- **Límite:** demasiados estados o efectos pueden producir carreras, renderizados costosos y dependencias obsoletas. Limpiar listeners y abortar peticiones anteriores.
- **Pregunta:** ¿Cómo actualiza el menú al cambiar de sección?
- **Explicación:** abre `HubMenu`; cada grupo usa la ruta activa y estado abierto, se reutiliza en escritorio y móvil. La sección cambia; no hay que construir otra web.

### Next.js
- **Qué es y por qué:** framework React que reúne interfaz, servidor y rutas HTTP; gestiona compilación, imágenes, módulos y páginas.
- **Dónde:** `app/page.tsx`, `app/sign-in/[[...sign-in]]/page.tsx`, `app/api/*/route.ts`, `next.config.ts`, `proxy.ts`.
- **Cómo / problema:** App Router asigna rutas a carpetas. Route handlers ejecutan lógica servidor; componentes cliente usan interacción. Carga diferida de secciones reduce código inicial. Next/Image entrega imágenes adecuadas; no es necesario servir el original completo a cada móvil.
- **Límite:** una app Next.js no es privada automáticamente; configurar auth, caché y secretos. Funciones tienen cuotas/tiempo de ejecución del hosting.
- **Pregunta:** ¿Por qué tener rutas API en el mismo proyecto?
- **Explicación:** facilita mantener contratos y desplegar juntos, pero la frontera de seguridad sigue siendo HTTP/servidor: nunca entregar secretos al navegador.

### API
- **Qué es y por qué:** contrato HTTP que permite leer o escribir datos de forma controlada.
- **Dónde:** `app/api/data` (resumen autorizado), `app/api/action` (JDP), `/api/home-context`, `/api/institutional-report`, APIs de Academia.
- **Cómo / problema:** GET devuelve datos; POST pide mutación; valida identidad, rol, origen e input. 401 sin sesión, 403 sin permiso, 409 conflicto, 200 éxito confirmado; respuestas privadas no-store.
- **Límite:** cliente externo puede invocar la API; nunca confiar en campos role/userId que envía. Aceptar HTTP no prueba que el dato fue escrito si hay error transaccional.
- **Pregunta:** ¿Un Star puede mandar `role:admin` desde consola?
- **Explicación:** no adquiere rol; el servidor resuelve su identidad y permisos. Mostrar una prueba de 403 con sesión ficticia y una operación admin permitida.

### Frontend y backend
- **Qué son y por qué:** frontend es el espacio visible; backend decide reglas, acceso y persistencia. Separarlos impide que el usuario cambie las reglas editando HTML.
- **Dónde:** `app/components` frente a `lib/*-store.ts`, `lib/database.ts`, `app/api`.
- **Cómo / problema:** una tarjeta de solicitud presenta el estado devuelto; `selectParticipant` en servidor comprueba candidatura, estado de reunión y unicidad. Backend devuelve un conflicto si otro admin seleccionó primero.
- **Límite:** las reglas compartidas del frontend mejoran experiencia pero no reemplazan servidor. Datos extra que recibe el frontend siguen siendo visibles en Network.
- **Pregunta:** ¿Dónde debería validarse que solo esté confirmado un Star?
- **Explicación:** en backend y base. Botón deshabilitado contribuye a UX, pero no es suficiente.

## 3. Datos, identidad y despliegue

### PostgreSQL
- **Qué es y por qué:** motor relacional para datos persistentes compartidos, transacciones, índices y restricciones.
- **Dónde:** `migrations/001-shared-store.sql`, `lib/database.ts` y `lib/store.ts`.
- **Cómo / problema:** una fila de solicitud tiene meeting_id, user_id y estado. `UNIQUE(meeting_id,user_id)` evita duplicar solicitudes; índice único parcial por meeting_id con estado confirmed impide dos confirmados. Una transacción hace todos los cambios o ninguno.
- **Límite:** los datos JSON de algunos módulos no están completamente normalizados. Con gran volumen habrá que medir y decidir índices y paginación. Respaldo no es lo mismo que replicación.
- **Pregunta:** ¿Qué pasa si dos administradoras confirman al mismo tiempo?
- **Explicación:** muestra la cláusula WHERE status='confirmed'; PostgreSQL rechaza la segunda confirmación incluso si la pantalla aún no se actualizó. Demostración local con dos peticiones paralelas.

### Neon
- **Qué es y por qué:** servicio administrado de PostgreSQL. Permite conexión desde las funciones de Vercel sin mantener un servidor propio.
- **Dónde:** `@neondatabase/serverless` en `lib/database.ts`; `scripts/migrate-database.mjs` con esquema explícito.
- **Cómo / problema:** la aplicación abre conexión con una variable privada, elige `search_path` fijo validado, usa transacciones. QA/revisión tienen esquemas distintos. Se realizan copias/recuperación en entornos separados.
- **Límite:** latencia de red, suspensión, cuotas, retención y disponibilidad dependen de plan. Neon no decide quién tiene rol admin; aplicación sí.
- **Pregunta:** ¿Un esquema es una base totalmente independiente?
- **Explicación:** es un espacio de nombres dentro de la base; separa tablas de demo si se usa el ámbito correctamente. Requiere validación server-side y credenciales protegidas; no equivale por sí solo a aislamiento completo.

### Clerk
- **Qué es y por qué:** proveedor de identidad y sesiones. Permite acceso personal y verificación del correo sin programar un sistema propio de contraseñas.
- **Dónde:** `proxy.ts`, `lib/auth.ts`, `lib/auth-policy.ts`, `app/sign-in/[[...sign-in]]/page.tsx`.
- **Cómo / problema:** Clerk acredita sesión y correo; Hub lo cruza con directorio y rol habilitado. El proyecto tiene beta de desarrollo y guardas para el espacio real; no se comparte contraseña.
- **Límite:** dependencia del proveedor y configuración; instancia de desarrollo no es activación de producción. No asegura roles que programa el Hub.
- **Pregunta:** ¿Clerk impide que un Star lea notas de coordinación?
- **Explicación:** Clerk prueba identidad; el servidor filtra datos y aplica permisos. Para datos reales hacen falta dominio e instancia aprobados.

### Vercel
- **Qué es y por qué:** plataforma donde se compila y sirve Next.js, CDN y funciones. Mantiene un alias estable y versiones de despliegue.
- **Dónde:** `vercel.json`, `next.config.ts`, variables privadas del proyecto.
- **Cómo / problema:** build a partir de commit, despliegue candidato, prueba y promoción al alias; los handlers conectan a Neon. Un rollback de código puede restaurar una versión compatible.
- **Límite:** cuotas, cold start, cron, términos y dependencia de red. Volver a despliegue anterior no borra ni restaura cambios en la base.
- **Pregunta:** ¿Por qué verificar candidato antes de mover enlace?
- **Explicación:** Isa/Ela tienen una URL estable; primero comprobar build y permisos de esa versión, luego mover alias y validar SHA y acceso.

### Git y GitHub
- **Qué son y por qué:** Git guarda historial de código, ramas y diferencias; GitHub aloja repositorio y colaboración.
- **Dónde:** historia `git log`, cambios `git diff`, rama main; el lockfile y migraciones también están versionados.
- **Cómo / problema:** una rama de trabajo aísla cambios; commit describe una unidad comprobada; push fast-forward conserva historia. Se puede identificar qué versión resolvió un problema.
- **Límite:** Git no guarda automáticamente base ni secretos; borrar una clave de último commit no la invalida en historia. Prohibido subir .env, dumps reales o tokens.
- **Pregunta:** ¿Cómo relacionas versión del enlace con el código?
- **Explicación:** muestra SHA del commit y metadatos del despliegue Vercel, alias y READY; conserva versión estable. Nunca muestres variables privadas.

### Autenticación y autorización
- **Qué son y por qué:** autenticación confirma quién accede, autorización qué puede hacer y ver. Son controles diferentes.
- **Dónde:** `lib/auth.ts`, `lib/account-roles.ts`, `lib/user-directory.ts`, `lib/review-session.ts`, `lib/hub-data.ts`.
- **Cómo / problema:** identidad verificada se traduce a usuario autorizado. Aplicación verifica rol y propietario por operación, restringe revisión a su scope; owner tiene rol Star y admin cuando le corresponde, no roles arbitrarios.
- **Límite:** una cookie robada o acceso de proveedor mal gestionado sigue siendo riesgo; requerir cierre, rotación y mínimo privilegio. No basta ocultar menús.
- **Pregunta:** ¿Por qué un host no puede consultar el candidato no elegido?
- **Explicación:** host recibe solo reuniones asignadas y registros confirmados; la proyección filtra criterios y candidatos en servidor antes de serializar.

### Modelo de datos
- **Qué es y por qué:** estructura de entidades e invariantes para conservar operaciones consistentes.
- **Dónde:** `migrations/001-shared-store.sql`, `lib/types.ts`, `lib/activities.ts`, `lib/projects.ts`, `lib/portfolio.ts`.
- **Cómo / problema:** registros en colección+id con JSON validado; aplicaciones, notificaciones, criterios y metadatos tienen tablas propias. Meeting contiene referencia a host, Registration conecta meeting y Star, report guarda hechos por autor. Una actividad, inscripción y asistencia son etapas distintas.
- **Límite:** colecciones JSON dan flexibilidad beta pero pueden crecer; las relaciones se validan en reglas y deben seguir coherentes. No se infieren datos faltantes.
- **Pregunta:** ¿Por qué no guardar solo el nombre del Star en la reunión?
- **Explicación:** perderíamos historial de solicitudes, estados, cancelaciones y quién fue seleccionado. Las entidades separadas permiten reconciliar y auditar.

## 4. Dispositivos, idiomas, consistencia y calidad

### PWA (Progressive Web App)
- **Qué es y por qué:** web instalable en navegadores compatibles, con icono y ventana independiente, sin tener que distribuir una app de tienda.
- **Dónde:** `app/manifest.ts`, `app/components/PwaControls.tsx`, `public/brand/app-*.png`, `public/hub-worker.js`.
- **Cómo / problema:** manifest declara nombre, iconos, scope y standalone; el navegador decide si ofrece instalación. Worker muestra pantalla offline general y permite actualizar.
- **Límite:** capacidades cambian por navegador/OS; no hay sincronización offline de escrituras ni pruebas físicas garantizadas. PWA no es app nativa.
- **Pregunta:** ¿Pueden entrar a Zoom sin conexión?
- **Explicación:** no. El worker da instrucciones genéricas; agenda, datos privados y escrituras requieren red.

### Service Workers
- **Qué son y por qué:** procesos del navegador gestionados por origen que pueden manejar navegación offline, actualización y eventos push.
- **Dónde:** `public/hub-worker.js`; `PwaControls` gestiona registro/actualización.
- **Cómo / problema:** en navegación GET propia intenta fetch y, si falla, devuelve HTML estático sin cuentas. Maneja eventos de actualización y notificación. Guarda solo asociación de dispositivo opaca, no reuniones en caché.
- **Límite:** ciclo de vida controlado por navegador; una pestaña puede tener código antiguo. No confundir Storage de preferencias locales con caché de datos.
- **Pregunta:** ¿Por qué no cachear todas las reuniones para que carguen más rápido?
- **Explicación:** en un dispositivo compartido podría mostrar enlaces o perfiles a la siguiente cuenta. Es mejor mostrar estado sin conexión y obtener datos vigentes al volver.

### Web Push
- **Qué es y por qué:** canal opcional del navegador y sistema operativo para avisos cuando la web no está abierta.
- **Dónde:** `lib/push-policy.ts`, `lib/push-client.ts`, `lib/push-store.ts`, `lib/push-dispatch.ts`, `public/hub-worker.js`; Mi cuenta.
- **Cómo / problema:** gesto voluntario solicita permiso, suscripción incluye claves, VAPID autentica emisor y contenido va cifrado; servidor asocia dispositivo a cuenta y aplica categorías, silencio y dedupe. Binding+epoch evita reinstalar asociación antigua; mensaje visible genérico.
- **Límite:** sistema puede retrasar/no entregar; iOS requiere condiciones de instalación compatibles; cron y cuotas son limitados. No está habilitado para usuarios reales.
- **Pregunta:** ¿El Hub manda el enlace Zoom a la pantalla bloqueada?
- **Explicación:** no. Aviso genérico; al abrir, sesión y roles deciden qué datos se obtienen. Prueba aislada usa transporte interceptado, no un envío real.

### Internacionalización
- **Qué es y por qué:** soportar idiomas y formatos locales sin duplicar toda plataforma. No traduce nombres propios o contenido escrito por usuarios.
- **Dónde:** `lib/ui-language.ts`, `lib/ui-en.json`, `lib/time-zones.ts`, `lib/orlando.ts`, `app/components/LanguagePicker.tsx`.
- **Cómo / problema:** textos base y traducción según preferencia, HTML lang; Intl muestra fecha y zona. Una fecha registrada como hora Orlando se convierte en UTC y se representa en zona del estudiante.
- **Límite:** diccionario requiere revisión humana; nombres y datos externos no se inventan ni traducen automáticamente. Fechas ambiguas por DST requieren validación.
- **Pregunta:** ¿Por qué guardar fecha UTC y zona de origen?
- **Explicación:** compara una reunión de julio y diciembre: la diferencia de Orlando cambia por horario de verano; el instante UTC permite mostrar lo mismo a Bolivia o Argentina.

### Concurrencia
- **Qué es y por qué:** varias peticiones pueden coincidir. Hay que mantener invariantes incluso aunque dos personas actúen a la vez.
- **Dónde:** `lib/database.ts` usa transacción, bloqueo asesor por esquema para escrituras; `lib/meeting-version.ts` y `lib/store.ts` hacen control de versión; migración tiene índice único.
- **Cómo / problema:** un guardado con versión anterior provoca 409; lectura repetible ve un snapshot coherente y no toma bloqueo exclusivo de escritura. Si una transacción falla, rollback.
- **Límite:** bloquear un esquema completo es conservador y puede reducir throughput; optimizar después de medir. Red puede fallar después de commit: verificar estado.
- **Pregunta:** ¿Por qué no basta comprobar disponibilidad antes de enviar?
- **Explicación:** entre lectura y escritura puede haberse confirmado otro Star; se revalida dentro de la transacción. `tests/shared-storage.integration.ts` lanza ambas selecciones.

### Pruebas unitarias
- **Qué son y por qué:** pruebas pequeñas para reglas deterministas; detectan regresiones rápidas.
- **Dónde:** `tests/*.test.mjs`, `tests/excellence.test.mjs`, `tests/time-zones.test.mjs`, `tests/push-policy.test.mjs`.
- **Cómo / problema:** se dan entradas, se verifica salida o rechazo; por ejemplo interés inválido y fecha inexistente, prioridad de compromisos o binding revocado. Ejecuta `pnpm test`.
- **Límite:** no prueban todas las interacciones reales, configuración del proveedor o navegador.
- **Pregunta:** ¿Si pasan cientos de pruebas significa ausencia de errores?
- **Explicación:** no; solo casos especificados. Muestra exactamente qué comprueba una prueba y un límite no cubierto.

### Pruebas de integración
- **Qué son y por qué:** recorren API, reglas y almacenamiento juntos para detectar incompatibilidades y permisos fallidos.
- **Dónde:** `tests/excellence.integration.py`, `tests/presentation-handoff.integration.py`, `tests/shared-storage.integration.ts`, `tests/push-storage.integration.ts`.
- **Cómo / problema:** múltiples sesiones ficticias operan en un servidor local, otro proceso lee persistencia, PostgreSQL ejecuta carrera real; el transporte push se intercepta. Los navegadores verifican que la UI presenta realmente resultados.
- **Límite:** QA no equivale a producción ni a uso físico; distinguir 3 motores simulados de dispositivos, y sesión demo de identidad real.
- **Pregunta:** ¿Qué prueba verifica privacidad del enlace?
- **Explicación:** crea JDP ficticia, consulta como Star no confirmado, busca enlace ausente; confirma manualmente y consulta como seleccionado; retira participación y comprueba otra vez.

### Seguridad
- **Qué es y por qué:** limitar accesos, preservar confidencialidad, consistencia y disponibilidad; proteger especialmente datos de menores.
- **Dónde:** `lib/mutation-request.ts`, `lib/meeting-visibility.ts`, `lib/auth.ts`, `lib/workspace-policy.ts`, `lib/institutional-report.ts`, `docs/SEGURIDAD-RECUPERACION.md`.
- **Cómo / problema:** validar entradas en servidor, controlar origen y permisos, no devolver columnas privadas, proteger cookies, transacciones, limitar exportaciones, no cachear datos, auditar dependencias y ensayar copias.
- **Límite:** no hay seguridad absoluta; auditoría automatizada no certifica un pentest. Producción real exige responsable, retención, dominio apropiado, permisos y soporte.
- **Pregunta:** ¿Qué harías si se filtra un enlace?
- **Explicación:** contener y rotar el enlace con autoridad del host, revisar permisos/sesiones y alcance, documentar sin secretos; corregir en QA, comprobar y volver a operar solo tras validación.

## 5. Practica (responde con tus propias palabras)

1. Dibuja el recorrido de una solicitud e identifica qué archivos intervienen. Abre Network en una cuenta ficticia: compara resumen Star y admin sin mostrar datos privados.
2. Muestra `migrations/001-shared-store.sql`. Explica por qué una clave primaria y un índice parcial no son lo mismo.
3. Abre ambos casos JDP, compara el seguimiento: «entró»/«tuvo turno»/«compartió»; explica por qué no se mide éxito a partir de confirmado.
4. Haz `pnpm test` o una prueba sola (`node --experimental-strip-types --test tests/excellence.test.mjs`). Lee una afirmación y explica qué protege; simula un caso negativo en QA.
5. Abre el catálogo y el informe agregado. Explica por qué optamos por enlaces a recursos conocidos y por qué un contador no demuestra adopción.
6. Explica el plan de continuidad: acceso separado y responsable técnico; fallo de código frente a pérdida de datos. No digas que tienes control de la infraestructura que CODED aún no te otorgó.
7. Abre la pantalla del Star y el menú a 390 px. Enseña cómo encontrar una herramienta y omitir guía.
8. Explica sin vergüenza la colaboración con IA: asistió programación, traducción y pruebas; decisiones y verificación humana son necesarias. El asistente del Hub usa reglas del propio producto, no un clon de GPT.

**Regla para la reunión:** si no sabes un detalle, muestra dónde lo comprobarías. No inventes usuarios activos, porcentajes, ahorro, certificaciones ni aprobaciones. Puedes mostrar el valor del flujo y pedir un piloto medible.

Más: [Mapa de mantenimiento](MANTENIMIENTO.md) · [Guía de recorridos](GUIA-EXCELENCIA.md) · [Preguntas para Eduardo](PREGUNTAS-EDUARDO.md).
