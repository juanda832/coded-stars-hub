# Manual para mantener CODED Stars Hub

## Responsables

CODED debe designar dos personas con acceso separado para operar el producto y recuperar el servicio. La persona responsable del producto decide el alcance del piloto. Coordinación gestiona JDP y cuentas autorizadas. Desarrollo mantiene pruebas, dependencias y despliegues. La persona que supervise privacidad decide qué datos se conservan y qué hacer ante un incidente. La transferencia de propiedad y el alta de personas en los proveedores requieren decisión expresa.

## Mapa del código

| Parte | Dónde revisar |
| --- | --- |
| Vistas y navegación | `app/page.tsx`, `app/components`, `lib/navigation.ts` |
| Identidad, roles y acceso | `proxy.ts`, `lib/auth.ts`, `lib/auth-policy.ts`, `lib/user-directory.ts` |
| Datos visibles por rol | `app/api/data/route.ts`, `lib/hub-data.ts` |
| Entregas, selección y reportes | `lib/meeting-handoffs.ts`, `lib/store.ts`, `lib/reports.ts`, `migrations/001-shared-store.sql` |
| Aislamiento de demo | `lib/review-session.ts`, `lib/review-schema.ts`, `lib/presentation-case.ts` |
| Traducción | `lib/ui-en.json`, `lib/ui-language.ts`, `app/components/useHubLanguage.ts` |
| Integraciones | `app/api/calendar`, Clerk para acceso, Neon para PostgreSQL, Vercel para compilación y publicación |
| Pruebas | `tests/*.test.mjs`, `tests/*.integration.py`, `tests/*-storage.integration.ts` |

Next.js sirve React y las rutas que aplican permisos. Clerk verifica la identidad y PostgreSQL conserva los registros compartidos. SQLite soporta las pruebas locales. Las escrituras de una operación se aplican en una transacción. La restricción única de PostgreSQL protege la confirmación por reunión. La versión actual consulta el espacio y serializa operaciones por esquema. Si crecen el histórico o la concurrencia, midan latencia y tamaño de respuestas antes de dividir lecturas o paginar.

## Incorporar a otra persona de desarrollo

1. Dale acceso autorizado al repositorio y a una vista previa con datos ficticios. Instala Node 22.13 o superior y pnpm. Ejecuta `pnpm install --frozen-lockfile`.
2. Crea configuración local a partir de `.env.example`. Usa un `SESSION_SECRET` aleatorio para el modo de pruebas local y una ruta temporal en `CODED_DEMO_DB`. Inicia con `pnpm dev`. Si se van a probar sesiones de Clerk, usa la instancia de desarrollo y sus claves privadas en el entorno local.
3. Ejecuta `pnpm test`, `pnpm typecheck` y `pnpm build`. Las integraciones locales deben usar una base SQLite desechable. Para PostgreSQL, utiliza un esquema con prefijo `coded_hub_qa_`, aplica la migración a ese esquema y ejecuta `pnpm test:storage`. Comprueba que el entorno nunca apunta al esquema de trabajo del equipo.
4. Verifica la vista previa con perfiles ficticios, incluido publicar una entrega, confirmar uno de varios solicitantes, sacar un enlace de circulación y registrar seguimiento. Revisa en móvil y escritorio.
5. Antes de mover el dominio, guarda el identificador del despliegue estable y comprueba el SHA de la candidata. Publica en el proyecto Vercel existente y comprueba de nuevo el dominio, el acceso y los errores de ejecución.

## Configuración privada

| Variable | Para qué sirve |
| --- | --- |
| `NEXT_PUBLIC_CODED_AUTH_MODE`, `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY` | Modo de acceso e instancia de Clerk. Usa claves de producción únicamente en el dominio autorizado. |
| `CODED_ADMIN_ISA_EMAIL`, `CODED_ADMIN_ELA_EMAIL`, `CODED_OWNER_EMAIL` | Identidades administrativas administradas fuera del cliente. |
| `DATABASE_URL`, `DATABASE_URL_UNPOOLED`, `CODED_DATABASE_SCHEMA` | Conexión de aplicación, conexión directa para migración y esquema explícito del entorno. |
| `CODED_CALENDAR_SECRET`, `CODED_PUBLIC_SITE_URL` | Firma de suscripciones privadas y origen público. |
| `CODED_SEED_EXAMPLES`, `CODED_ALLOW_REAL_ACCOUNTS`, `NEXT_PUBLIC_CODED_WORKSPACE_MODE` | Guardas para separar beta, ejemplos y espacio de trabajo. |
| `SESSION_SECRET`, `CODED_DEMO_DB` | Sesión y base de la demostración local. |

## Operación y recuperación

- En cada entrega guarda SHA, identificador de Vercel, resultado de permisos y compatibilidad de migraciones. Ante una regresión, vuelve al despliegue estable desde Vercel si es compatible con el esquema actual. Verifica el dominio, el acceso y una lectura protegida.
- Una vuelta de código no restaura PostgreSQL. Antes de cualquier cambio de datos, acuerden objetivo de recuperación, ventana disponible y procedimientos de copia y restauración. Ensayen la restauración en una rama o esquema separado y comprueben recuentos de JDP, asignaciones y reportes antes de decidir un corte.
- Ante exposición de un enlace, coordinación avisa por el canal aprobado, cambia el enlace en el proveedor de reuniones y revisa sus permisos. La persona encargada de soporte registra hora, contexto y mitigación evitando copiar credenciales, enlaces privados o datos de menores.
- En cada revisión mensual, miren errores de acceso, latencia, volumen de avisos, cuentas pausadas, dependencias y consumo de proveedores. Retiren accesos de personas que ya no colaboran según el procedimiento aprobado. Mantengan al menos dos personas capaces de validar un despliegue y una restauración.

[Requisitos de producción](../PRODUCCION.md) · [Proceso JDP](../PROCESO-JDP.md)

## Consolidación de diciembre de 2026

- `lib/navigation.ts` es la fuente de grupos, rutas y vistas autorizadas; `HubMenu` y `QuickFind` usan las mismas decisiones de rol. Las rutas hash previas se preservan.
- `lib/home-context.ts`, `lib/home-context-store.ts` y `app/api/home-context` generan una proyección de Inicio pequeña y autorizada. La preferencia voluntaria de guía/intereses se limita a cuenta, rol y espacio en navegador (`lib/home-preferences.ts`); no es un nuevo registro de seguimiento.
- Los módulos cargados bajo demanda se concentran en `app/page.tsx`; `app/workspace-style.ts` separa los estilos del espacio autenticado de `app/access.css` y `app/core.css`. `app/excellence-shared.css` centraliza mejoras transversales de legibilidad, foco y áreas seguras. Evita volver a importar todos los estilos en `app/layout.tsx`.
- `withStoreRead` y `withDatabase(...,{readOnly:true})` permiten instantáneas coherentes sin el bloqueo exclusivo de escritura; `hub-data.ts` reutiliza directorio y agrupa aplicaciones/reportes. Las primeras lecturas de un ejemplo se inicializan dentro de la transacción de escritura previa.
- `lib/review-tour.ts` y `lib/education-tour-store.ts` preparan guías y ejemplos educativos solo en schemas QA/revisor. No reutilizar para dar de alta talleres reales.
- `lib/institutional-report.ts` define indicadores piloto a partir de agregados existentes, sin telemetría. `public/hub-worker.js` y `lib/push-client.ts` fijan la asociación de cuenta del dispositivo; mantener pruebas de dos pestañas y logout.
- Ver [runbook de seguridad, recuperación y soporte](SEGURIDAD-RECUPERACION.md) y [defensa técnica](DEFENSA-JUAN-DANIEL.md).
