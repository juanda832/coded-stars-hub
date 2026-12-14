# CODED Stars Hub · presentación para revisión

## Dirección visual

Fondos cálidos, tarjetas blancas y violeta para las acciones principales. Fotografías reales de los programas, sin ilustraciones generadas ni adornos en las pantallas de trabajo.

| Uso | Color |
| --- | --- |
| Fondo | `#F6F5F2` |
| Superficies | `#FFFFFF` |
| Acción principal | `#6E2CA3` |
| Títulos | `#2E2535` |
| Texto de apoyo | `#7C7183` |
| Bordes | `#E3DCE7` |

El logo mantiene el archivo original incorporado por solicitud del usuario. Las fuentes y licencias están en `BRAND_SOURCES.md` y `/photo-credits`.

## Textos

Títulos directos: Inicio, Reuniones, Solicitudes, Mensajes y Publicaciones. Se retiraron lemas, pasos duplicados y explicaciones repetidas. Se conservan las indicaciones que afectan una decisión: confirmación manual, privacidad del enlace, disponibilidad y estado de la solicitud.

La ayuda local se abre desde Ayuda. No forma parte de la navegación principal del celular. Mantiene su explicación de funcionamiento y sus límites; no se presenta como GPT.

## Fotografías

La colección reúne 59 fotografías de referencia. Los álbumes de Orlando, Europa y Tokio incluyen 17, 14 y 14 fotos, respectivamente. Otras 14 acompañan la Academia, la guía y el recorrido del Star. Son referencias externas y las actividades dependen de cada edición.

El mosaico de Inicio carga por grupos de hasta cinco fotos al aproximarse a la sección. El visor permite recorrer el álbum con miniaturas y las teclas de dirección. Las portadas de las reuniones, el acceso y los paneles del equipo conservan su selección independiente.

Los archivos están en `public/photos`. El registro de autores, fuentes y licencias está en `lib/destination-photos.json`, `lib/orlando.ts` y `lib/visual-photos.json`. La página bilingüe `/photo-credits` reúne los créditos. Los WebP de `public/photos/visual` conservan las condiciones de cada original, con reducción de tamaño, compresión y encuadre adaptable en pantalla.

Los dos recursos generados anteriores se retiraron de `public/illustrations` y se conservaron fuera del proyecto en `work/retired-generated-art`. No se incluyen en el paquete fuente actualizado.

## Pantallas

- Inicio del equipo: pendientes, próxima reunión y agenda.
- Solicitudes: un selector de reunión, contexto con foto y horario, filtros y perfiles.
- Coded Star: solicitud o participación actual y acciones de preparación y mensajes.
- Anfitrión: participante, acceso, indicaciones y preguntas.

Los títulos, roles, formularios y filtros se muestran en español. Las claves de programas, idiomas y permisos permanecen estables para conservar la selección y la seguridad. Los nombres de marca, autores y enlaces mantienen su escritura original.

Los estilos de esta edición están en `app/review-presentation.css`. La interfaz se revisó en escritorio y celular.


## Invitación visual a las JDP

El inicio sin solicitudes activas utiliza una portada con selector fotográfico de Orlando, Europa y Tokio. La próxima reunión se obtiene de las oportunidades reales de la cuenta y muestra día, hora local e idioma. El botón abre la ficha de la JDP; si no hay reuniones del programa, lleva a preparar la historia. No se inventan participantes, testimonios ni urgencia. Las tarjetas del equipo usan los mismos encuadres de portada y mantienen autoría y licencias en el visor.
