# Runbook · Seguridad, continuidad y recuperación

Beta de revisión; no aprobación de producción ni de tratamiento de datos reales. El repositorio no crea nuevos servicios de terceros, no activa recordatorios de usuarios reales ni altera credenciales o cuentas de Clerk.

## Alcance y controles

| Superficie | Control y evidencia técnica | Límite que hay que reconocer |
| --- | --- | --- |
| Identidad | Clerk verifica identidad en producción de beta; `lib/auth.ts`, `proxy.ts`, `lib/user-directory.ts` resuelven sesión, rol asignado y estado desde servidor. Login ficticio solo en local; cookies firmadas, vida limitada, HttpOnly/SameSite y limpieza al cambiar. | Una sesión verificada no equivale a permiso sobre todos los recursos. Código y configuración real deben comprobarse juntos antes de operar. |
| JDP y criterios | `lib/hub-data.ts`, `lib/meeting-visibility.ts`, `app/api/action`: autorizaciones y proyecciones; Star no confirmado no obtiene enlace, ni criterios internos. Se elimina una coincidencia del enlace privado en los campos visibles y avisos, aunque el texto se hubiese copiado allí. | Una URL ya copiada fuera del Hub no se puede hacer olvidar; el anfitrión debe rotarla si cambian permisos. No pegar datos privados en campos públicos. |
| Academia y trayectoria | API valida rol, pertenencia, estado, identificador y ámbito. Perfil propio, miembros autorizados, agregación de encuestas e informe de coordinación; no asigna mentores ni empareja automáticamente. | Mínimos de grupo no garantizan anonimato absoluto. No habilitar actividades, cohortes, mentorías ni constancias como oficiales sin aprobación. |
| Concurrencia | Transacción y bloqueo por esquema para las escrituras, restricción parcial única de confirmaciones; versión de edición impide sobreescritura silenciosa. Lecturas repetibles de solo lectura donde corresponde. | El bloqueo de todas las escrituras por esquema puede ser cuello de botella al crecer. Medir antes de introducir más granularidad. |
| API y exportación | Acceso a datos comprueba identidad, origen de mutaciones y ámbito; caché privada no persistente; CSV neutraliza fórmulas iniciales. Informes por período agregados. | No equivale a prueba de penetración independiente. Las descargas autorizadas se deben guardar de forma segura. |
| Revisión beta | `lib/review-session.ts`, `lib/review-schema.ts`, `lib/education-tour-store.ts`. Preparación de datos ficticios idempotente por recorrido/semanas y schema de reviewer, la API rechaza roles inconsistentes. | Un espacio de demo no debe convertirse en espacio real, ni usarse para guardar información personal. |
| PWA y push | `public/hub-worker.js` no guarda respuestas privadas; epoch del dispositivo y binding opaco impiden reactivar una asociación antigua desde otra pestaña. En logout se limpia la asociación y cierres de avisos. Consentimiento explícito, opciones por categoría y horas de silencio. Transportes cifrados; mensajes de pantalla bloqueada sin nombre/colegio/link. | Sistema operativo/proveedor puede retrasar o perder entregas; envío remoto sigue desactivado de revisión. Un token de dispositivo no se guarda en informes. |
| Dependencias | Lockfile reproducible, parche de `postcss-selector-parser` limitado al dev build, revisiones `pnpm audit --prod` y `pnpm audit`. | Auditoría refleja solo vulnerabilidades conocidas consultadas; programar revisiones, no afirmar seguridad total. |

## Antes de activar el espacio real

- Identidad y autoridad: CODED designa titular de dominio, GitHub, Vercel, Clerk, Neon, producto y privacidad, además de suplente técnico; accesos personales con mínimo privilegio.
- Configuración: verifica dominio HTTPS aprobado, Clerk de producción, esquema distinto vacío y configuración de autorización; las barreras de `lib/workspace-policy.ts` no se desactivan para facilitar una demo.
- Política de datos: inventario y finalidad de cada campo, base/autorizaciones aplicables, acceso, retención, corrección, exportación, eliminación y copias, aviso de incidentes y consentimiento para cualquier canal externo. Antes de usar datos de menores con un proveedor, responsables autorizados evalúan sus condiciones.
- Objetivos iniciales propuestos (no SLA): recuperar código en 30 min si el proveedor y responsable están disponibles; RPO de datos de 24 h solo como **objetivo por acordar**, sujeto a backups efectivos, y RTO de datos de 4 h tras ensayo. Medir y revisar con CODED; no prometer disponibilidad.
- Presupuesto y cuotas: acuerda plan y límites antes de producción. Vercel Hobby tiene restricciones de utilización, Pro se anuncia a partir de US$20/mes más consumo/asientos/impuestos. Clerk y Neon ofrecen niveles iniciales sujetos a límites. [Vercel](https://vercel.com/pricing) · [Hobby](https://vercel.com/docs/plans/hobby) · [Clerk](https://clerk.com/pricing) · [Neon](https://neon.com/pricing).

## Respaldo y restauración

**Nunca ejecutar restauración o recuperación directamente sobre el esquema de trabajo como ensayo.** Identifica proyecto, entorno, esquema y versión por dos personas antes de operar. Copias autorizadas cifradas, acceso restringido y retención acordada. No guardar secretos ni dumps de datos reales en Git, capturas o canales de soporte.

1. Registrar SHA, ID de despliegue estable, migraciones aplicadas, volumen y hora. Exportar solo el esquema autorizado con `pg_dump --schema=<esquema_autorizado> --no-owner --no-privileges` a almacenamiento cifrado. Mantener conexión y credenciales fuera de historial y logs. Verificar código de salida y checksum del archivo.
2. Comprobar ventana de recuperación y backup en Neon. La restauración a un punto temporal depende del plan y de su configuración, no asumir que toda retención gratis cubre el piloto. Usar una rama aislada autorizada o un esquema QA nuevo; para renombrar un dump de prueba comprobar referencias, no reemplazar texto indiscriminadamente en un dump real. [Documentación Neon](https://neon.com/docs/postgres/backup-restore/backups).
3. Restaurar con `ON_ERROR_STOP` / transacción cuando sea compatible. Comparar recuentos y contenido de tablas, integridad de claves, restricción de confirmación única, indicadores de muestra. Probar las lecturas por rol, una asignación ficticia, el cierre y una exportación. Validar permisos antes de apuntar un entorno a la copia.
4. Medir tiempo real, registrar diferencias y responsable. Solo con orden expresa del titular decidir cambiar el puntero de datos real o recuperar registros; preservar una copia del estado anterior y conciliar operaciones que ocurrieron después del punto de restauración.
5. Borrar los artefactos temporales de QA conforme al plan; jamás borrar el schema o registros de beta/trabajo como parte de la prueba.

## Incidente: decisión y recuperación

| Prioridad | Ejemplo | Acción |
| --- | --- | --- |
| P0, seguridad/datos | Acceso indebido, enlace privado divulgado, datos mezclados, dos confirmaciones | Pausar cambios y datos reales, avisar por contacto institucional aprobado, contener (revocar sesión/link/permiso según responsable), conservar evidencia mínima sin secretos, investigar y ensayar corrección aislada. Reanudar solo con autorización y verificación. |
| P1, operativo | No se puede registrar una JDP o seleccionar a un Star; fallo de login general | Usar agenda/canal habitual; no repetir guardados sin comprobar. Recuperar despliegue estable compatible, verificar acceso y conciliar. |
| P2, experiencia | Texto cortado, filtro confuso, error de traducción | Registrar ejemplo ficticio, impacto, navegador, pasos, esperado. Preparar corrección pequeña y probar. |

**Rollback de código:** Vercel → proyecto existente → despliegue READY anterior y su SHA → rollback/promoción autorizada. Confirmar que el schema es compatible; una vuelta de código no restaura datos. Verificar alias, acceso sin sesión, API privada, lectura autorizada y logs sin información personal. GitHub conserva el historial; no usar force push. Si una migración no es reversible, no improvisar rollback: trabajar en una recuperación separada.
**Rotación:** titular rota credenciales en proveedor y configura variables privadas por entorno; prueba una candidata aislada, luego revoca la clave vieja y sesiones según alcance. VAPID nuevo exige reinscripción de dispositivos; calendario rotado invalida suscripciones firmadas. No publicar valores, no enviar por chat.
**Monitoreo:** accesibilidad y errores de guardado con cuenta ficticia periódica; revisar fallos, latencia, cuotas, sesiones y cambios de dependencias al menos mensualmente y antes de cada publicación. Nunca registrar payloads de JDP, búsquedas privadas, cookies o claves en un servicio de diagnóstico.

## Recordatorios: alternativas sin contratos nuevos

- Avisos internos: siempre primera vía. Calendario personal suscrito: segundo mecanismo independiente y manual. No depende del permiso push.
- Cron de Vercel: según [documentación actual](https://vercel.com/docs/schedules/cron-jobs/usage-and-pricing), Hobby permite como máximo una ejecución diaria por tarea, con precisión de hora; no cumple recordatorio a minutos.
- [Vercel Schedules](https://vercel.com/docs/schedules): ofrece otra modalidad con mínimo de 15 min en Hobby y ventana de dispersión. Es función en evolución; confirmar disponibilidad, cuotas, costes, autenticación de llamadas y cumplimiento antes de habilitar. Puede servir en piloto si la tolerancia de entrega es amplia. No activada.
- Ejecutor de CODED ya autorizado: una tarea periódica que llame al endpoint protegido con secreto rotado y registro mínimo es alternativa. Requiere titular, presupuesto/límites y mantenimiento; no otorgar credenciales a servicios gratuitos desconocidos.
- Web Push en iOS/iPadOS: requiere instalación en pantalla de inicio en versiones compatibles y un gesto voluntario; [WebKit](https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/). El proveedor de notificaciones no garantiza entrega al minuto.

**Decisión:** no activar envíos externos ni programaciones en esta beta. Mantener avisos internos; probar transporte y revocación solo en QA.

## Riesgos y criterios de avance

- Alto: dominio/Clerk producción y aprobación de tratamiento de menores ausentes. Bloquean piloto real.
- Alto: titular institucional y suplente, política de retención y recuperación, presupuesto/plan según términos. Bloquean producción.
- Medio: prueba física móvil y lector de pantalla nativo pendiente si no hay dispositivos autorizados; verificar antes de ampliar cohortes.
- Medio: recordatorios en segundo plano, entrega real del proveedor, recuperación ante desastre de todo el proyecto y escalado de DB. Medir y aprobar antes de activarlos.
- Bajo: refinamiento de traducciones y biblioteca; revisar fuentes periódicamente y retirar enlace si ya no es válido.

Ver [Producción](../PRODUCCION.md), [Manual](MANTENIMIENTO.md) y [piloto](PILOTO-INSTITUCIONAL.md).
