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

## Operación Excelencia · 12 de diciembre de 2026

Base de comparación: `5f75ad1d4a919642538165b581a7c43b90f58aa1`. Se recorrieron 127 vistas autenticadas antes y otras 127 después en Chrome de escritorio y perfiles simulados de diferentes anchos. Perspectivas: Star nuevo, Star experimentado, Isa, Ela, anfitriones, propietario y responsable institucional dentro de revisión. No se usaron cuentas reales de estudiantes ni se enviaron mensajes. Las capturas de la ficha de acceso público se obtuvieron sin entrar a cuentas privadas.

| Hallazgo | Corrección comprobable |
| --- | --- |
| Menú largo: tareas secundarias competían con la agenda | Grupos por perfil, rutas compatibles, búsqueda global incluyendo submódulos; teclado, divulgación de grupos y acceso móvil. |
| Inicio dependía de si había JDP, escasa visibilidad de compromisos académicos | JDP confirmada primero; estados pendientes y novedades, proyección de talleres/proyectos/oportunidades/recursos, preferencias locales voluntarias; tareas académicas de coordinación solo cuando hay datos. |
| Incorporación dispersa | Guía breve por rol, omitir y retomar en Ayuda/Mi cuenta, videos tutoriales reutilizados. No pedir notificaciones en login. |
| Colisión de tarjetas y formularios a 320 px; información repetida | Filtros claros, traducciones opcionales plegables, composición de Academia y tarjetas adaptadas. |
| Contraste/etiquetas | Nueva legibilidad en acceso, controles compartidos, nombres accesibles coincidentes con lo visible. En 92 vistas auditadas con axe se registraron 115 violaciones por página en la base y 3 tras primera integración; se corrigieron las dos causas de los tres avisos, con comprobaciones dirigidas. No es una certificación WCAG. |
| Carga innecesaria del acceso | Separación CSS de acceso/espacio privado, módulos secundarios bajo demanda, imágenes dimensionadas; no cachear datos privados. |
| Consultas repetidas y bloqueo en lecturas | Reutilizar directorio, indexar registros de historial y lecturas coherentes de solo lectura sin bloqueo exclusivo en vistas. Prueba real de concurrencia PostgreSQL (24 comprobaciones) y recuperación de cinco tablas en esquema QA separado. |
| Asociación push tras revocación en otra pestaña | Epoch y binding opaco; rechazo de asociación vieja, plazo de espera, comprobación adicional si cierre de sesión ocurre durante visualización. Push remoto desactivado. |
| Material institucional disperso | Tres recorridos guiados, demostraciones etiquetadas, registro agregado de piloto, guía por rol, runbook y defensa técnica. |

La auditoría de 127 vistas cubrió las rutas relevantes de agenda, solicitudes, preparación, experiencia, publicaciones, oportunidades, trayectoria, cuentas, mensajes, Academia y administración; 92 vistas recibieron el chequeo axe. Se añadieron 10 casos unitarios a la base de 289. Se ejecutaron 21 suites HTTP y un recorrido UI de 32 comprobaciones (navegadores locales, datos ficticios); resultados de una muestra, no de personas reales. La comparación de latencia de consulta directa a Neon con la misma pequeña fixture (tres repeticiones/rol) fue: Star 4.616 → 4.662 ms de mediana (sin mejora concluyente); coordinación 3.671 → 3.337 ms (aprox. 9%). Mide red desde el equipo de QA, no tiempos de Vercel ni tráfico real. El cambio busca reducir bloqueo y crecimiento combinatorio; no se promete una mejora universal.

**Principios usados, sin copiar interfaces:** jerarquía y legibilidad del [HIG de Apple](https://developer.apple.com/design/human-interface-guidelines/layout); herramientas claras y menos trabajo accesorio según [Linear Method](https://linear.app/method/introduction); agrupación plegable y búsqueda según [Notion](https://www.notion.com/help/guides/navigating-with-the-sidebar); confianza y evaluación de accesibilidad como práctica de [Airbnb](https://www.airbnb.ca/help/article/3928); navegación consistente respetando finalidad según [Duolingo](https://blog.duolingo.com/core-tabs-redesign/). Para Stars se privilegia autonomía, competencia y contribución real: no rachas, recompensas ni presión artificial. Estas referencias no son colaboraciones ni marcas incorporadas.

[Guía de revisión](GUIA-EXCELENCIA.md) · [Defensa técnica](DEFENSA-JUAN-DANIEL.md) · [Seguridad, respaldo y soporte](SEGURIDAD-RECUPERACION.md).
