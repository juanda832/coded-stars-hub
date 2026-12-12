# Avisos del dispositivo

El canal opcional vive en **Mi cuenta → Avisos en este dispositivo**. El navegador pide permiso al pulsar **Activar avisos**. Cada dispositivo puede elegir confirmaciones y cambios de JDP, consultas y respuestas, oportunidades, resultados e incidencias o recordatorios. Las horas de silencio se calculan en la zona del dispositivo y admiten intervalos que cruzan medianoche. Los avisos del Hub siguen disponibles si una entrega externa falla o vence.

La pantalla bloqueada muestra una frase general en español o inglés. Al abrir el aviso se vuelve a Inicio, donde el Hub aplica su sesión y permisos habituales. Tras cerrar sesión o cambiar de rol desde el Hub se retira la asociación del dispositivo; si la revocación remota falla, el worker suprime el aviso con la asociación local. Se detectan las asociaciones ajenas al iniciar otra cuenta en el mismo navegador. Una suscripción renovada por el navegador requiere volver a confirmar desde el Hub.

## Configuración privada para una prueba autorizada

La beta inicia con el envío desactivado. En un entorno aislado, genera un par VAPID con `pnpm exec web-push generate-vapid-keys`. Configura `CODED_WEB_PUSH_ENABLED=true`, `CODED_WEB_PUSH_CONTACT=mailto:...`, `CODED_WEB_PUSH_PUBLIC_KEY` y `CODED_WEB_PUSH_PRIVATE_KEY`. La clave privada se queda en variables privadas del servidor. Conserva el par estable para que el navegador pueda reconocer una suscripción existente. Si se cambia la clave, los dispositivos deben volver a activar los avisos.

Las oportunidades por coincidencias tienen un control adicional y separado, `CODED_PUSH_OPPORTUNITY_MATCHES=true`. Solo se considera la primera publicación verificada y solo si el Star declaró el programa correspondiente y eligió esa categoría.

Los cambios de JDP reúnen y envían los avisos después de guardar la operación. Los recordatorios y los avisos que esperan el fin del silencio pueden procesarse con GET en `/api/push/dispatch`, desde un ejecutor autorizado con `Authorization: Bearer <secreto>`. Configura `CODED_WEB_PUSH_CRON_SECRET`, o `CRON_SECRET` para Vercel, con al menos 32 caracteres. El repositorio no configura una ejecución programada en la beta. Vercel Hobby admite cada Cron una vez al día y con una ventana de ejecución aproximada. El plazo exacto de entrega depende del ejecutor, el navegador y el sistema operativo. [Límites de Vercel](https://vercel.com/docs/cron-jobs/usage-and-pricing)

## Protección y mantenimiento

- Las altas se restringen a un origen reconocido de Web Push. Los endpoints y claves del dispositivo quedan en la base compartida privada. El navegador guarda en IndexedDB solo un identificador opaco de esta asociación.
- El registro de entrega confirma el trabajo antes de contactar al proveedor para evitar reintentos duplicados. Los errores temporales pueden perder una entrega externa. El identificador de aviso también evita que reenvíos de proveedor acumulen tarjetas duplicadas.
- Un proceso activo elimina asociaciones caducadas, respuestas 404 o 410, usuarios desactivados y dispositivos sin confirmación de uso en 60 días. El control de duplicados vence tras 7 días. Al deshabilitar completamente el canal, un mantenimiento debe retirar de forma explícita los registros privados de las colecciones `push_devices` y `push_jobs` si la política de retención lo requiere. No inspecciones las suscripciones en informes ni registros públicos.
- iOS y iPadOS requieren abrir la aplicación desde la pantalla de inicio y pulsar el botón para pedir permiso. Algunos dispositivos o navegadores pueden bloquearlo desde sus ajustes. [WebKit sobre Web Push](https://webkit.org/blog/13878/web-push-for-web-apps-on-ios-and-ipados/)
- Web Push usa VAPID y los servicios integrados del navegador. No se necesita una suscripción comercial. El almacenamiento, las invocaciones y un eventual calendario con mayor frecuencia dependen del plan aprobado. [VAPID RFC 8292](https://www.rfc-editor.org/rfc/rfc8292)

## Pruebas aisladas

`pnpm test` cubre validación de URL, filtros, horarios y la respuesta del worker ante una asociación incorrecta. Ejecuta `pnpm exec node --conditions=react-server --import tsx tests/push-storage.integration.ts` para probar aislamiento por cuenta, cifrado VAPID, preferencias, carrera de reclamos, recordatorios, bajas y respuesta 410 con una base SQLite nueva y un transporte interceptado. Una prueba del proveedor y la notificación del sistema operativo requiere identidades y dispositivos autorizados.

## Consolidación de diciembre de 2026

Las preferencias iniciales se limitan a reuniones y mensajes; el resto se elige de forma voluntaria. El worker mantiene una revisión (epoch) de la asociación de dispositivo; una pestaña antigua no puede volver a establecer una asociación invalidada por otra. Las operaciones con dispositivo tienen plazo de espera, y la interfaz distingue la supresión local de la revocación remota, sin prometer eliminación que no haya podido verificar. No se activa un ejecutor. Consulta [las alternativas y el procedimiento de recuperación](SEGURIDAD-RECUPERACION.md#recordatorios-alternativas-sin-contratos-nuevos).
