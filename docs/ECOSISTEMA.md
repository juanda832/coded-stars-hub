# CODED Stars Hub · Academia y comunidad

Guía de revisión para Isa, Ela y coordinación. Esta ampliación integra nuevas herramientas con las JDP, cuentas, trayectoria, agenda y publicaciones que ya existen. No representa una aprobación ni una oferta oficial de actividades de CODED.

## Empezar

1. Entra en [CODED Stars Hub](https://coded-stars-beta.vercel.app/) con tu cuenta autorizada.
2. Abre **Academia** desde el menú. Allí están reunidos los módulos de desarrollo.
3. Para practicar sin tocar datos de trabajo, entra en **Revisión beta** y selecciona un perfil ficticio. Los datos de ese recorrido permanecen en su espacio aislado. En la beta no se deben registrar datos reales de menores.
4. Para volver a las JDP, elige **Reuniones**, **Solicitudes** o **Seguimiento**. Las operaciones existentes no cambian.

| Módulo | Coordinación | Star |
|---|---|---|
| Talleres | Crear borrador, definir fecha/zona/aforo, publicar, revisar solicitudes, confirmar, registrar asistencia, completar o cancelar y archivar | Explorar actividades publicadas, solicitar, retirar, ver estado propio, materiales e incorporar a su calendario |
| Proyectos | Crear etapas, hitos, tareas, recursos y entregables; revisar interés y autorizar miembros | Explorar, expresar interés y consultar el espacio de proyectos autorizados |
| Generaciones | Crear cohortes reales cuando estén autorizadas; registrar membresías y responsabilidades y documentar cambios | Ver exclusivamente su propia membresía y procedencia |
| Recursos | Revisar contenido y fuente, destacar, editar o archivar | Buscar recursos accesibles por categoría, idioma, nivel y tipo |
| Encuestas | Preparar preguntas, destinatarios, modo de privacidad, fechas, publicar/cerrar y exportar agregados | Participar si está dentro de la audiencia y del período |
| Mentorías | Solo recorrido ficticio en Revisión beta, sin API real, contactos ni asignación automática | Solicitud, agenda y evaluación ficticias |
| Estadísticas | Consultar el resumen existente y generar un informe del período | Sin acceso al informe institucional |

Los anfitriones también pueden abrir Academia para consultar recursos y responder encuestas dirigidas a ellos. No acceden a la gestión de talleres, proyectos o generaciones.

Utilizar ejemplos ficticios en Revisión beta. Las reuniones, talleres y cohortes no se inventan en espacios compartidos. No se envían mensajes al guardar un registro.

## Informes

En Estadísticas, selecciona Informe por período, introduce dos fechas inclusivas en UTC (máximo 366 días), genera y descarga CSV o abre la versión para imprimir/guardar PDF. El informe no contiene correos, teléfonos, identificadores individuales ni textos privados. Los CSV neutralizan fórmulas iniciales de hojas de cálculo.

- **JDP:** cohorte por comienzo programado. «Cerrada» es el estado del Hub; si el horario terminó sin cierre explícito aparece separado. «Realizada» se basa en la respuesta del anfitrión asignado y «sin información» es un estado distinto. Asistencia, testimonio y ausencia de turno se cuentan a partir del Star confirmado en JDP cerradas o cuyo horario ya terminó; la falta de informe no se interpreta como ausencia. Solicitudes y confirmaciones son estados actuales de esa cohorte.
- **Reconfirmaciones:** se cuentan avisos de asignación al anfitrión posteriores al primero. No son sustituciones verificadas de personas diferentes y pueden subestimar eventos históricos. La mediana de minutos usa fechas de solicitud y actualización de confirmaciones vigentes cuando ambas son válidas.
- **Talleres:** registros que empiezan dentro del período, sin borradores; las asistencias se cuentan por inscripciones confirmadas en actividades finalizadas y se separa la falta de registro. Las evaluaciones de los confirmados son de 1 a 5 después de finalizar y el promedio se presenta desde tres respuestas. Las categorías muestran solicitudes, no valoración del éxito.
- **Comunidad:** membresías incorporadas durante el período y verificaciones registradas al corte; desglose de grupos de al menos cinco membresías. Se cuentan oportunidades con aprobación registrada y entradas de trayectoria compartidas y verificadas dentro del período. No son cifras de reconocimiento oficial.
- **Proyectos:** activos y participantes autorizados al consultar, finalizaciones e intereses registrados dentro del período.
- **Biblioteca:** recursos internos y externos publicados y revisados al consultar; nuevas publicaciones en el período. Los enlaces editoriales a fuentes oficiales no implican relación institucional.
- **Encuestas:** agrupación por fecha de apertura, respuestas agregadas cuando se cierra. No se derivan conclusiones psicológicas.
- **Mentoría:** solo datos de demostración en un espacio ficticio. Fuera de ese ámbito no se contabiliza mentoría real.

Una métrica de stock (por ejemplo recursos disponibles) refleja el momento de consulta, incluso si el período seleccionado es histórico; no es una reconstrucción de estados pasados. No hay estimaciones de horas ahorradas.

## Privacidad

Los permisos se aplican en servidor y no dependen de ocultar botones. Se reutilizan Clerk, Neon, scopes de revisión y los roles actuales. Identificar una membresía como declarada, registrada o verificada permite distinguir su origen; no debe inferirse experiencia oficial.

Para encuestas, el modo identificado guarda la cuenta junto con las respuestas y solo expone agregados por interfaz. El modo confidencial conserva un recibo seudonimizado para impedir respuestas duplicadas y almacena los resultados de forma agregada. No garantiza anonimato absoluto frente al operador de la base de datos, respuestas de texto autoidentificables o grupos reducidos. Los resultados confidenciales tienen controles de cierre y tamaño mínimo; no pedir nombres ni información sensible.

Los proyectos no incluyen chat privado ni directorio público. Mentorías no permiten contactos personales, registro libre de mentores o emparejamiento automático. El lanzamiento a menores y la verificación institucional siguen requiriendo autorización de CODED.

## Compartir por WhatsApp

En Academia, coordinación dispone de mensajes prellenados para JDP, talleres, oportunidades y acceso al Hub. Se puede copiar, revisar y editar fuera del Hub, o abrir WhatsApp para escoger manualmente destinatario. No se envía nada desde la plataforma, no se leen contactos y no se incluye enlace privado de Zoom ni información de cuentas.

El [Centro de ayuda de WhatsApp](https://faq.whatsapp.com/5913398998672934/) documenta el enlace de conversación con texto prellenado. La opción manual no contrata la API empresarial. La [política empresarial](https://business.whatsapp.com/policy) exige autorización/consentimiento aplicable y reglas para iniciar conversaciones; los mensajes empresariales automatizados pueden requerir plantillas aprobadas. La [tarifa oficial de Meta](https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing/) describe cobros por mensajes entregados según categoría y mercado, con excepciones de servicio. No se activa WhatsApp Business Platform ni se presume que los recordatorios automáticos sean gratis.

Si en el futuro se aprueba una integración automatizada, se deberá definir finalidad, consentimiento, proveedor/propiedad de la cuenta empresarial, plantillas, límites, presupuesto, retirada del consentimiento y auditoría de entregas. La primera versión permanece manual.

## Fuentes académicas

La selección inicial incluye enlaces a materiales oficiales, nunca copias de cursos. Los recursos son accesibles gratuitamente o indican posibles costos opcionales, sin afirmar que una certificación, hardware o colaboración con CODED sea gratis u oficial.

- [MDN Learn](https://developer.mozilla.org/en-US/docs/Learn_web_development/About)
- [Harvard CS50x](https://cs50.harvard.edu/x/syllabus/)
- [Google Machine Learning Crash Course](https://developers.google.com/machine-learning/crash-course)
- [Khan Academy](https://support.khanacademy.org/hc/en-us/articles/202260114-Does-it-cost-money-to-use-Khan-Academy)
- [Micro:bit Educational Foundation](https://microbit.org/projects/make-it-code-it/)
- [NASA Science](https://science.nasa.gov/learn/lessons-and-activities/)
- [OpenLearn](https://www.open.edu/openlearn/education-development/talk-the-talk)
- [Consumer Financial Protection Bureau](https://www.consumerfinance.gov/consumer-tools/educator-tools/youth-financial-education/teach/)
- [Society for Science, fundamentos ISEF](https://www.societyforscience.org/isef/the-basics/)
- [OpenLearn, emprendimiento](https://www.open.edu/openlearn/money-business/entrepreneurship-ideas-reality/)
- [OpenLearn, trabajo en equipos](https://www.open.edu/openlearn/money-business/leadership-management/how-teams-work/content-section-0)
- [Society for Science, criterios de evaluación](https://www.societyforscience.org/isef/grand-award/criteria/)

Verifica edad y términos del proveedor antes de crear cuentas externas. Isa y Ela pueden ajustar las fichas desde coordinación.

## Costos y mantenimiento

No se han contratado servicios adicionales ni activado una API de pago. Se conserva el despliegue existente y las colecciones del Hub, sin introducir otra plataforma de datos. El uso futuro de hosting y base de datos depende de los límites del plan actual ([Vercel](https://vercel.com/pricing), [Neon](https://neon.com/pricing)); no se promete gratuidad ilimitada. No se requiere una compra para evaluar esta versión.

Para reportar un problema, anota perfil ficticio, sección, acción, dispositivo/navegador y resultado esperado. Evita incluir datos privados en capturas.

La revisión de diciembre consolidó los accesos de Academia en el menú y búsqueda global, hizo más seguros y compactos los filtros y formularios móviles, y agregó un recorrido institucional de ejemplo y un resumen de evaluación de participación. Consulta [guía de uso y recorridos](GUIA-EXCELENCIA.md) y [definiciones de medición](PILOTO-INSTITUCIONAL.md#medición-mínima-del-piloto).
