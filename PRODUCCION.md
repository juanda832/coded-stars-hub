# Espacio de trabajo para Isa y Ela

**Preparado técnicamente, pendiente de activación.** El enlace actual sigue siendo la beta con acceso de desarrollo; su agenda compartida empieza vacía. Los ejemplos quedan en recorridos opcionales separados. Todavía no debe utilizarse como sistema definitivo con datos reales.

## Preparado

- Permisos personales de administración para Juan, Isa y Ela; no se comparten contraseñas. Cada persona verifica su correo.
- Un espacio del equipo vacío, separado de la base de ejemplos. No se precargan colegios, reuniones, solicitantes, perfiles ni asignaciones ficticias.
- Crear una JDP con los cinco datos del host: colegio, programa opcional, fecha, hora de Orlando y enlace. Los datos opcionales permanecen vacíos si no fueron informados.
- Publicaciones del equipo y avisos internos, guardados para las administradoras autorizadas.
- Recorridos de prueba separados por administradora y por base, para que los ejemplos no afecten el trabajo compartido.
- Protección que rechaza activar este espacio en Vercel con claves de desarrollo, un dominio vercel.app, una base de ejemplos o accesos administrativos sin configurar.

## Falta para activar los datos del equipo

1. **Un dominio autorizado.** Puede ser un subdominio que CODED autorice dentro de su dominio, por ejemplo `hub.codingeducation.us`; no se ha solicitado ni configurado ese nombre. Hace falta que quien controle el dominio autorice sus registros.
2. **Clerk de producción.** Crear/configurar la instancia para el dominio, sus registros y certificados; habilitar los mismos tres accesos administrativos con sus permisos privados y sus correos inicialmente pendientes de verificación personal. Las identidades de desarrollo no se convierten en identidades verificadas de producción.
3. **Google, si se quiere mantener ese botón.** Configurar las credenciales OAuth propias del equipo para el dominio autorizado; las credenciales compartidas de desarrollo no sustituyen ese paso. El acceso por correo debe probarse en producción con destinatarios controlados.
4. **Activar el espacio preparado y probarlo.** Comprobar el dominio, una entrada real de cada administradora realizada por ella misma y el guardado compartido de una JDP autorizada. El enlace anterior debe dirigir al dominio definitivo.

No se compró un dominio, no se aceptaron condiciones nuevas y no se enviaron invitaciones. Los correos externos de avisos siguen pendientes por la decisión anterior del titular; se mantienen los avisos internos.

## Configuración técnica preparada

Mantener el proyecto y repositorio existentes. Usar la misma base PostgreSQL y su esquema separado `coded_hub_team`. La beta vacía usa `coded_hub_beta_empty` con `CODED_SEED_EXAMPLES=false`; el esquema anterior `coded_hub_beta` queda conservado fuera del espacio activo y los recorridos mantienen sus esquemas privados. Vaciar la beta no activa el modo del equipo ni cambia sus requisitos de producción.

- `NEXT_PUBLIC_CODED_WORKSPACE_MODE=team`
- `NEXT_PUBLIC_CODED_AUTH_MODE=clerk`
- `CODED_DATABASE_SCHEMA=coded_hub_team`
- `CODED_PUBLIC_SITE_URL`: origen HTTPS del dominio autorizado.
- Claves de Clerk de producción y correos de las tres administradoras en las variables privadas correspondientes.

Las variables de activación todavía no se aplicaron al despliegue. Las comprobaciones del servidor impiden sustituirlas por claves de desarrollo o reutilizar una base que tenga la marca de ejemplos. Conservar los datos existentes: no borrar tablas ni reiniciar la beta para activar el espacio nuevo.

## Estudiantes y otros accesos

La autorización para que coordinación cargue sus reuniones y publicaciones no habilita automáticamente el registro de menores. Las altas de personas reales y el tratamiento de sus datos requieren la autorización correspondiente antes de cambiar `CODED_ALLOW_REAL_ACCOUNTS`. Los recorridos ficticios se deshabilitan cuando esa opción está activa. No se modificó esta restricción durante la preparación.

## Fuentes del requisito de acceso

Clerk indica que producción necesita un dominio propio y que vercel.app no permite configurar los registros necesarios: [despliegue en Vercel](https://clerk.com/docs/guides/development/deployment/vercel). Su [guía de producción](https://clerk.com/docs/guides/development/deployment/production) también requiere credenciales OAuth propias para los proveedores sociales. Las instancias de desarrollo tienen [diferencias de seguridad y de sesiones](https://clerk.com/docs/guides/development/managing-environments) y no se presentan aquí como acceso definitivo.

## Decisión de adopción institucional

La demostración y el ensayo con datos ficticios se pueden hacer en la beta. Para operar con datos reales, CODED debe aprobar el alcance, responsable y suplente, dominio, presupuesto y política de datos. La revisión técnica de producción incluye estos acuerdos.

| Tema | Estado y decisión pendiente |
| --- | --- |
| Identidad y dominio | La beta usa Clerk de desarrollo. CODED autoriza el subdominio y habilita una instancia de producción con cuentas personales. Probar inicio, revocación y recuperación con identidades controladas. [Clerk para Vercel](https://clerk.com/docs/guides/development/deployment/vercel) |
| Datos y separación | Se probó PostgreSQL en un esquema de QA. Para operación real, verificar esquema institucional, revisiones de permisos, titular de la base y alertas. |
| Copias y restauración | Acordar pérdida de datos aceptable y tiempo de recuperación, confirmar la ventana habilitada en Neon y ensayar restauración en un entorno aislado. Documentar quién puede restaurar y cómo se verifica. [Restauración y ramas en Neon](https://neon.com/docs/introduction/branching) |
| Retención y eliminación | La interfaz permite pausar cuentas y conserva su historial. Falta definir plazos y un proceso responsable para exportar, corregir, eliminar o anonimizar datos, incluidas copias e identidades de Clerk. |
| Datos de menores | CODED decide autorización, alcance y responsables. Limitar los campos a lo necesario para coordinar, restringir enlaces y estadísticas individuales, y evitar usar conversaciones y testimonios para propósitos distintos sin aprobación. |
| Incidencias y observabilidad | Confirmar responsables, acceso a registros, tiempo de respuesta y procedimiento de aviso. Antes de ampliar, observar disponibilidad, errores de autenticación, fallos al guardar y latencias de lectura. |
| Continuidad | Designar titular y suplente en repositorio, Vercel, Clerk, base y dominio. Registrar presupuesto, acceso de recuperación y mantenimiento. [Manual operativo](docs/MANTENIMIENTO.md) |

### Costos de referencia

- **Vercel.** Hobby está destinado a uso personal no comercial. Pro se anuncia desde **US$20 al mes** y puede añadir consumo o asientos. CODED debe comprobar qué plan corresponde a su uso institucional. [Precios de Vercel](https://vercel.com/pricing) · [Condiciones de Hobby](https://vercel.com/docs/plans/hobby)
- **Clerk.** La tarifa pública ofrece un nivel sin cuota que incluye hasta **50.000 usuarios retenidos al mes** por app. Revisar qué funciones, dominio y nivel de soporte necesita CODED. [Precios de Clerk](https://clerk.com/pricing)
- **Neon.** El nivel gratuito publicado incluye **100 horas de cómputo, 1 GB de almacenamiento y 5 GB de egreso mensuales por proyecto**. Launch depende del consumo, con **US$15 al mes** como ejemplo del proveedor para una carga intermitente de 1 GB. Las necesidades de recuperación pueden cambiar el plan adecuado. [Precios de Neon](https://neon.com/pricing)
- **Dominio, soporte y mensajería.** Un subdominio de un dominio que ya gestione CODED evita registrar otro nombre. Hay que presupuestar la atención operativa y cualquier proveedor de envío que se apruebe. Los avisos internos sirven para el piloto.

Con Vercel Pro y los otros proveedores dentro de sus niveles gratuitos, la referencia de infraestructura empieza en **US$20 al mes** antes de consumo adicional, impuestos y trabajo humano. Es un escenario de planificación, no una cotización ni un compromiso de gasto.

## Actualización de excelencia

La renovación de experiencia e infraestructura no activa este espacio. Antes de cualquier piloto con datos reales, completar la revisión de riesgos, acceso institucional, recuperación y consentimiento descrita en [Seguridad y recuperación](docs/SEGURIDAD-RECUPERACION.md). Los recordatorios push externos siguen apagados; no se contrataron servicios. La versión de revisión permite recorrer los tres flujos con ejemplos aislados.
