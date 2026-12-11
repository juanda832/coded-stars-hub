# Auditoría de CODED Stars Hub

**Referencia** `ef1710e`. Se revisó el acceso público del dominio existente y se probaron flujos autenticados con datos ficticios. La revisión es técnica y de producto. No hay resultados de adopción ni evaluación independiente de usuarios reales.

## Qué debe entender cada perfil

| Perfil | Primeros cinco segundos | En treinta segundos | En tres minutos |
| --- | --- | --- | --- |
| Primera visita | A qué espacio entró y dónde iniciar sesión. | Qué correo corresponde, cómo cambiar el idioma y dónde pedir ayuda. | Entrar con su cuenta habilitada y reconocer su tarea principal. La invitación y verificación reales dependen de la coordinación. |
| Coded Star | Su próxima acción o estado aparece arriba. | Puede distinguir entre oportunidad, solicitud pendiente y participación confirmada. | Busca una JDP, solicita o ensaya un recuerdo. |
| Anfitrión | Ve sus reuniones y el botón de envío a coordinación. | El botón abre los campos de calendario en un paso y explica el destino. | Envía un ejemplo sin completar información que no le dieron. |
| Isa | Puede detectar JDP por publicar, falta de cobertura y sustituciones. | Abre una entrega o revisa solicitudes y candidatos. | Publica una JDP y deja encaminada la selección manual. |
| Ela | Ve el mismo flujo de coordinación con su propia cuenta. | Abre seguimiento, mensajes o revisión beta sin buscar entre ajustes. | Revisa un caso, registra un aporte o simula el perfil Star. |
| Propietario | Ve coordinación y el selector del perfil autorizado. | Puede revisar el Hub como Star y regresar al perfil de trabajo. | Abre un recorrido privado y comprueba la experiencia antes de mostrarla. |
| Dirección | Identifica la relación entre entrega, confirmación y resultado. | Encuentra los dos casos ficticios en Revisión beta. | Ve una solicitud, selección y evidencia del resultado con la guía de presentación. |

Son objetivos de una revisión guiada. El piloto debe verificar si personas nuevas los alcanzan sin ayuda.

## Secciones y decisiones

| Sección | Uso y decisión |
| --- | --- |
| Inicio | Atención diaria. Muestra la siguiente acción y el estado del trabajo. Mantiene novedades y fotografías de referencia más abajo. |
| Reuniones | Flujo central. Conserva búsqueda, fecha local, programa e idioma y una entrada directa al envío para anfitriones. |
| Solicitudes y mis solicitudes | Vista específica para la decisión de coordinación y para el seguimiento del Star. Mantiene historial y filtros. |
| Preparación y mi experiencia | El Star ensaya su testimonio o reporta qué pasó. Ambas tareas consisten en plazos diferentes y siguen accesibles. |
| Participante y resultados | El anfitrión ve a quién dar el turno y registra la reunión terminada. |
| Seguimiento | Coordinación contrasta respuestas, registra incidencias y acuerdos. Acceso directo desde la barra móvil de coordinación. |
| Mensajes | Preguntas internas, instrucciones y avisos. Conserva el acceso habitual por perfil. |
| Estadísticas y publicaciones | Herramientas de consulta y contenido menos frecuentes. Pueden abrirse desde **Más herramientas** o la búsqueda. |
| Cuentas y mi cuenta | Gestión y configuración, con alcance por rol. Se mantienen junto a los recursos secundarios. |
| Ayuda y revisión beta | Apoyo para resolver tareas y un recorrido protegido para mostrar casos. La revisión beta permanece visible para coordinación fuera de los recorridos. |
| Fotos de programas | Recursos para recordar experiencias, citar las fuentes y preparar testimonios. Se pueden abrir desde el inicio y la galería de referencia. |

## Imágenes revisadas

La galería activa contiene **24 fotografías** de referencia con autor, licencia, fuente, descripción y texto alternativo. Los archivos aprobados para la galería suman 14,15 MB en origen, repartidos entre 10 de Orlando, 7 de Londres/Europa y 7 de Tokio. La interfaz solicita tamaños adecuados mediante Next.js. El acceso usa carga diferida en las imágenes decorativas para priorizar el formulario. Los créditos visibles identifican las fuentes de cada foto.

La selección actual cubre parques, Centro Espacial Kennedy, museos, arquitectura y espacios tecnológicos. El material de NASA se puede evaluar para usos informativos si se revisan los derechos de cada archivo y se acredita la fuente. Por ahora, se conservaron las fotos de referencia con atribución ya registrada y se evitó introducir material que pueda confundirse con un evento oficial de CODED. [Créditos](https://coded-stars-beta.vercel.app/photo-credits) · [Guía de imágenes y medios de NASA](https://www.nasa.gov/nasa-brand-center/images-and-media/)

## Privacidad, accesibilidad y límites de prueba

- El servidor aplica roles y alcance de datos. El Star confirmado recibe el enlace de una JDP activa. Un enlace ya copiado se gestiona en el proveedor de videollamada. Las rutas privadas de escritura usan el mismo control de origen.
- Los recorridos de demo siguen ligados a almacenamiento de revisión. La comprobación de concurrencia usa un esquema QA de PostgreSQL. Vercel, Clerk y la base del trabajo real requieren titulares autorizados.
- El contraste, el foco, los controles, el flujo por teclado y el movimiento reducido se contrastan contra WCAG 2.2. El examen automático y el árbol de accesibilidad del navegador forman parte de la revisión. Todavía queda un recorrido con lector de pantalla nativo. [WCAG 2.2](https://www.w3.org/TR/WCAG22/)
- La evaluación de rendimiento público se limita al acceso sin sesión. Los flujos autenticados se miden con datos ficticios en local. El INP de uso real queda pendiente de tráfico autorizado y suficiente.

## Evaluación crítica

La beta puede mostrar el producto y repetir el flujo completo con datos ficticios. La adopción institucional depende de confirmar que el flujo ahorra o aclara trabajo a coordinación y facilita que los Stars se ofrezcan, junto con la aprobación del dominio, identidad, privacidad, recuperación y soporte. Sería prematuro estimar participación o tiempo ahorrado antes del piloto.

[Presentación](../PARA-MOSTRAR.md) · [Piloto](PILOTO-INSTITUCIONAL.md) · [Producción](../PRODUCCION.md) · [Mantenimiento](MANTENIMIENTO.md)
