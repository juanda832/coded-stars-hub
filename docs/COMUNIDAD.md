# PWA, oportunidades y trayectoria en CODED Stars Hub

## Para Isa y Ela

- **Oportunidades** reúne las JDP abiertas y otras convocatorias. Para publicar una convocatoria, registren el organizador, la fuente oficial, el costo real cuando se conozca, los requisitos y la fecha límite. Revisen las convocatorias pendientes antes de publicar. Pueden cerrar o archivar una opción desde su ficha. La solicitud de una JDP sigue pasando por coordinación.
- **Revisar trayectoria** muestra solo las entradas que un Star decidió compartir con coordinación. Revisen la información recibida antes de marcarla como verificada. Si el Star modifica o retira una entrada compartida, ese estado pierde vigencia.
- **Constancias de demostración** se usan dentro del recorrido ficticio de Revisión beta. Completen una JDP de ejemplo con asistencia registrada, entren como Star para solicitar y vuelvan al perfil de coordinación para emitir. El código QR verifica el estado del ejemplo y la fecha, sin identificar a la persona. Prueben también Revocar. Cada pantalla marca la constancia como **DEMOSTRACIÓN — SIN VALIDEZ OFICIAL**.
- **Revive tu experiencia** conserva los videos y fotos acreditados. El enlace original queda disponible si el servicio externo impide reproducirlo.

## Para Stars

- En **Mi cuenta → Aplicación del Hub**, revisa cómo instalar el Hub. Usa las opciones del navegador para añadirlo a Inicio, al escritorio o al Dock. Si aparece una actualización, guarda tu trabajo antes de aplicarla.
- En **Mi trayectoria**, las entradas que escribes son privadas de entrada. Las participaciones del Hub se muestran separadas de tus entradas. Puedes compartir una entrada concreta para que coordinación la revise y retirar ese acceso después. Para guardar un PDF, abre la opción de impresión y elige Guardar como PDF en el navegador. La exportación es personal y lleva una indicación de que no es un documento oficial.
- En **Oportunidades**, abre una JDP desde el catálogo o sigue la fuente oficial de una convocatoria. Si una oportunidad es externa se indica en su ficha.
- La beta usa avisos del Hub. El envío Web Push queda pendiente de aprobación, claves institucionales y una prueba de recepción en los dispositivos del piloto.

## Operación y privacidad

El manifiesto se sirve en `/manifest.webmanifest`. `/hub-worker.js` usa la red para las navegaciones. Cuando la red falla, construye una página de desconexión con el idioma elegido. No introduce una caché para sesiones, páginas autenticadas, datos de estudiantes, API, reuniones ni operaciones pendientes. El navegador permanece al mando del almacenamiento normal bajo las políticas HTTP existentes. La instalación y la actualización se verifican por navegador. En iOS/iPadOS, el push estándar requiere abrir la app desde la pantalla de inicio y pedir permiso a partir de un gesto. [WebKit](https://webkit.org/blog/13878/)

Oportunidades, trayectoria, avisos y constancias usan las tablas existentes con nuevas colecciones privadas. No se aplica una migración destructiva. Las solicitudes de constancias requieren un Star confirmado con asistencia registrada en una JDP ficticia completada. Solo coordinación puede emitir o revocar. La consulta pública recibe un identificador aleatorio y lee un registro separado sin identidad, colegios, enlaces ni comentarios. El QR se genera en el navegador, sin servicio externo.

Web Push usa el protocolo estándar con VAPID. Las preferencias y la suscripción se vinculan a la cuenta y al navegador. El sistema entrega textos genéricos, exige un consentimiento explícito y conserva las novedades internas. La inicialización y el envío dependen de la configuración privada. La programación de recordatorios requiere aprobación operativa y un disparador compatible con el plan. No se han contratado nuevos servicios. [Web Push](https://web.dev/articles/push-notifications-web-push-protocol) · [Límites de Vercel Cron Jobs](https://vercel.com/docs/schedules/cron-jobs/usage-and-pricing) · [Límites de Vercel Schedules](https://vercel.com/docs/schedules/limits)

## Asistente y Vimeo

El asistente local utiliza reglas y solo consulta el contexto que corresponde al rol. Puede llevarte a Oportunidades y Mi trayectoria. No emite, publica, asigna ni envía mensajes. Para un piloto es la opción más consistente: funciona sin una API de modelos y con navegadores diversos. El modelo local de Chrome tiene restricciones de equipos y plataformas. Ollama sin nube necesita un equipo que CODED mantenga. Una API remota implicaría revisar tratamiento de datos, edad de los usuarios y costo. [Chrome Prompt API](https://developer.chrome.com/docs/ai/prompt-api) · [Ollama](https://docs.ollama.com/faq) · [Condiciones de Gemini Developer API](https://aistudio.google.com/docs/terms#age-requirements)

Una muestra oficial de Vimeo avanzó en WebKit, pero en Chrome se quedó al inicio incluso desde el reproductor directo del proveedor. El Hub distingue una reproducción atascada del iframe disponible y destaca el enlace original. Se conservaron el aislamiento del iframe y el parámetro DNT. [Eventos de Vimeo](https://github.com/vimeo/player.js#events)

## Costos y aprobaciones

Instalar como PWA no requiere pago en las tiendas. El cambio agrega cero contrataciones. Los costos de Vercel y Neon siguen dependiendo de sus planes y del consumo del equipo. Vercel anuncia Hobby para proyectos personales no comerciales y Pro desde USD 20 mensuales. El plan gratuito público de Neon indica 100 horas de cómputo (CU-h) y 1 GB por proyecto. Son referencias públicas, no una lectura del saldo de esta cuenta. [Precios de Vercel](https://vercel.com/pricing) · [Precios de Neon](https://neon.com/pricing)

Continúan sujetos a aprobación institucional los perfiles y datos reales de estudiantes, los testimonios de menores, la emisión de constancias oficiales y la entrega externa de avisos. Antes de ampliar, definan quién puede supervisar los envíos, retirar contenido, atender incidencias y resolver solicitudes de datos. [Preparación de producción](../PRODUCCION.md)
