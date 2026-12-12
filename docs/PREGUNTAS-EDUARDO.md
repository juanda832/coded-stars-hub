# Preguntas para la presentación a Eduardo

| Pregunta | Respuesta para la reunión |
| --- | --- |
| ¿Qué problema resuelve? | Da seguimiento a una JDP desde el calendario del anfitrión hasta el resultado. La solicitud, la confirmación y el testimonio son etapas distintas. Cada perfil puede ver la parte que necesita. |
| ¿Por qué cambiar algo si ya usamos WhatsApp? | WhatsApp puede seguir para conversaciones rápidas. El Hub deja registrado el horario elegido, quién pidió participar, quién quedó confirmado y qué pasó al final. El piloto debe mostrar si reunir esos pasos facilita la coordinación. |
| ¿Por qué volvería un Star? | Para encontrar una reunión que le quede bien, saber si fue confirmado y preparar su intervención. Las contribuciones se reconocen a partir de testimonios registrados. La recurrencia voluntaria se medirá durante el piloto. |
| ¿Quién decide quién participa? | Isa o Ela, según los criterios de cada reunión. La aplicación acepta varios solicitantes y PostgreSQL impide que queden dos confirmados en la misma JDP. Una cancelación devuelve el caso a coordinación. |
| ¿Quién puede ver el enlace? | Coordinación y el anfitrión asignado. El Star lo recibe para una reunión activa cuando queda confirmado. Al retirar su participación o cerrar la reunión, el Hub deja de entregárselo. El proveedor de videollamada controla el acceso a su reunión y la revocación de enlaces previamente compartidos. |
| ¿Cómo adapta fechas e idiomas? | El registro original interpreta la hora como `America/New_York`, incluidos los cambios de hora de verano. Cada usuario ve la agenda en su zona. La interfaz ofrece español e inglés. El idioma requerido por la JDP es un campo independiente y se puede omitir. |
| ¿Cómo se protegen los datos de menores? | La beta usa ejemplos. Antes del piloto con personas reales, CODED define qué datos son necesarios, quién autoriza su uso, quién puede acceder, durante cuánto tiempo se conservan y cómo responde a una solicitud o incidente. |
| ¿Cómo se incorporan nuevos usuarios? | Coordinación crea un acceso de anfitrión o Star con un correo autorizado. La identidad usa Clerk y el servidor verifica el perfil habilitado. Las cuentas de administración las configura quien tenga la responsabilidad institucional. |
| ¿Cuánto costará? | Hoy se puede mostrar la beta existente. Para uso institucional hay que confirmar que el plan de Vercel admite ese uso, más dominio, usuarios, almacenamiento, recuperación y soporte. La hoja de producción incluye precios de referencia y supuestos. [Costos y requisitos](../PRODUCCION.md) |
| ¿Quién lo mantiene y qué pasa si Juan Daniel se va? | CODED debe nombrar una persona responsable y una suplente. Con acceso autorizado al repositorio, alojamiento, Clerk y PostgreSQL pueden compilar, probar, publicar y ejecutar el procedimiento de recuperación. [Manual de mantenimiento](MANTENIMIENTO.md) |
| ¿Qué pasa si falla el Hub? | Se registra la incidencia, el anfitrión y coordinación mantienen la reunión con el calendario y el canal que ya usan, y el equipo recupera la última versión estable. Al volver, se concilian solicitudes y asignaciones antes de repetirlas. |
| ¿Cómo se utilizó IA? | Se usó para asistir en desarrollo, traducción y pruebas. El asistente que ve el usuario usa reglas locales y la información autorizada de su perfil. Sus borradores pasan por revisión humana antes de enviarse. |
| ¿Qué partes comprende Juan Daniel? | Esto lo responde Juan Daniel con una demostración. Puede abrir el archivo de permisos, mostrar una solicitud en el navegador, explicar por qué solo queda un confirmado y ejecutar una prueba. Queda disponible el mapa de código para preparar esa explicación. [Mapa de código](MANTENIMIENTO.md) |
| ¿Escala a más sedes? | Se pueden usar distintas zonas horarias y gestionar programas en la misma plataforma. Antes de aumentar el alcance hay que medir concurrencia, volumen histórico y soporte. La beta protege operaciones concurrentes con transacciones y una restricción en PostgreSQL. |

Las hipótesis de adopción son temas para medir, no resultados del piloto. [Propuesta de piloto](PILOTO-INSTITUCIONAL.md)

## Consolidación · preguntas adicionales

- **¿Qué personaliza el Inicio?** Reglas verificables: próxima JDP confirmada, compromisos, estados e intereses elegidos por el Star. No se infiere personalidad ni se consulta un modelo de IA.
- **¿Cómo se mide la adopción?** Agregados derivados de las JDP, talleres, proyectos y aportes existentes, más observación voluntaria del piloto. Diferenciamos solicitud, confirmación, asistencia y testimonio; no estimamos ahorros ni uso real antes de medir.
- **¿Qué significa instalación?** Es una PWA desde el navegador compatible, no una aplicación de tienda. El contenido privado no se guarda en la caché del worker; las escrituras requieren conexión.
- **¿Qué preparó Juan para defenderlo?** Tres recorridos, un guion de presentación y una guía que conecta cada tecnología con su archivo y una prueba. Véase [guía técnica](DEFENSA-JUAN-DANIEL.md).
