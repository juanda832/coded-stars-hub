import type { UiLanguage } from './ui-language'
import type { OpportunityIssue, OpportunityStatus } from './opportunities'

const english = {
  title:'Opportunities', intro:'Explore workshops, projects, and other ways to take part in CODED.', picture:'Photo credits',
  managedIntro:'Review the official source, dates, and cost before opening an opportunity.',
  relatedProgram:'Related program', anyProgram:'No specific program',
  add:'New opportunity', edit:'Edit opportunity', loading:'Loading opportunities…', retry:'Try again', cancel:'Cancel',
  category:'Category', anyCategory:'All categories', status:'Status', anyStatus:'All statuses', featured:'Featured',
  emptyTitle:'There are no published opportunities in this view', emptyAdmin:'Create a draft to review the source before publishing.',
  emptyStar:'Check the JDPs open for applications below or try another filter.', emptyHost:'Opportunities will appear once coordination publishes them.',
  declared:'Source', deadline:'Deadline', eventDate:'Event date', organizer:'Organizer', location:'Location', language:'Language',
  format:'Format', cost:'Cost', requirements:'Requirements', apply:'Open registration', officialSource:'View original source',
  jdp:'JDPs open for applications', jdpOption:'JDPs', jdpIntro:'Share what you learned with families exploring a CODED program.',
  noJdp:'There are no JDPs open for applications right now.', meeting:'View and apply',
  editTitle:'Title', description:'Description', start:'Where to start', details:'Dates and details', authorization:'Source and editorial review',
  verification:'Verification note for coordination', consent:'I checked the source, dates, cost, and permission to share.',
  sourceLink:'Reference link', officialLink:'Registration or official information link', sourceType:'Origin',
  deadlineZone:'Deadline time zone (if stated by the organizer)', noZone:'Not stated',
  noZoneHelp:'Automatic closure applies only when the source states the time zone.', amount:'Amount', currency:'Currency code (e.g. USD)',
  translation:'English version (optional)', englishTitle:'Title in English', englishDescription:'Description in English',
  publish:'Publish opportunity', publishUpdate:'Publish changes', draft:'Save draft', unpublish:'Unpublish to draft',
  close:'Close opportunity', archive:'Archive', closeQuestion:'Close this opportunity?', archiveQuestion:'Archive this opportunity?',
  closeNote:'It will remain available under Closed, with registration closed.', archiveNote:'It will disappear from the community. Coordination can reopen it from Archived.',
  saving:'Saving…', saved:'Opportunity saved.', archiveSaved:'Opportunity archived.', closeSaved:'Opportunity closed.',
} as const
const spanish: Record<keyof typeof english,string> = {
  title:'Oportunidades', intro:'Encuentra talleres, proyectos y otras formas de participar en CODED.', picture:'Créditos de imagen',
  managedIntro:'Revisa la fuente oficial, las fechas y el costo antes de abrir una oportunidad.',
  relatedProgram:'Programa relacionado', anyProgram:'Sin programa específico',
  add:'Nueva oportunidad', edit:'Editar oportunidad', loading:'Cargando oportunidades…', retry:'Volver a intentar', cancel:'Cancelar',
  category:'Categoría', anyCategory:'Todas las categorías', status:'Estado', anyStatus:'Todos los estados', featured:'Destacada',
  emptyTitle:'No hay oportunidades publicadas en esta vista', emptyAdmin:'Crea un borrador para revisar la fuente antes de publicar.',
  emptyStar:'Consulta las JDP abiertas más abajo o prueba otro filtro.', emptyHost:'Las oportunidades aparecerán cuando coordinación las publique.',
  declared:'Fuente', deadline:'Fecha límite', eventDate:'Fecha de la actividad', organizer:'Organizador', location:'Ubicación', language:'Idioma',
  format:'Modalidad', cost:'Costo', requirements:'Requisitos', apply:'Abrir inscripción', officialSource:'Ver fuente original',
  jdp:'JDP abiertas a solicitudes', jdpOption:'JDP', jdpIntro:'Comparte lo que aprendiste con familias que están conociendo un programa de CODED.',
  noJdp:'Por ahora no hay JDP abiertas a solicitudes.', meeting:'Ver y solicitar',
  editTitle:'Título', description:'Descripción', start:'Información principal', details:'Fechas y detalles', authorization:'Fuente y revisión editorial',
  verification:'Nota de verificación para coordinación', consent:'Comprobé la fuente, las fechas, el costo y el permiso para compartir.',
  sourceLink:'Enlace de la fuente', officialLink:'Enlace de inscripción o información oficial', sourceType:'Origen',
  deadlineZone:'Zona horaria de cierre (si la indica el organizador)', noZone:'Sin información',
  noZoneHelp:'El cierre automático requiere la zona horaria indicada en la fuente.', amount:'Importe', currency:'Código de moneda (por ejemplo, USD)',
  translation:'Versión en inglés (opcional)', englishTitle:'Título en inglés', englishDescription:'Descripción en inglés',
  publish:'Publicar oportunidad', publishUpdate:'Publicar cambios', draft:'Guardar borrador', unpublish:'Despublicar a borrador',
  close:'Cerrar oportunidad', archive:'Archivar', closeQuestion:'¿Cerrar esta oportunidad?', archiveQuestion:'¿Archivar esta oportunidad?',
  closeNote:'Seguirá en Cerradas, con la inscripción cerrada.', archiveNote:'Dejará de mostrarse en la comunidad. Coordinación puede reabrirla desde Archivadas.',
  saving:'Guardando…', saved:'Oportunidad guardada.', archiveSaved:'Oportunidad archivada.', closeSaved:'Oportunidad cerrada.',
}
export type OpportunityCopy = Record<keyof typeof english,string>
export const opportunityCopy = (language: UiLanguage): OpportunityCopy => language === 'en' ? english : spanish

export const opportunityLabels = {
  category:{
    competition:['Competencia','Competition'], workshop:['Taller','Workshop'], learning:['Formación','Learning'],
    leadership:['Liderazgo','Leadership'], mentorship:['Mentoría','Mentorship'], volunteering:['Voluntariado','Volunteering'],
    steam:['Proyecto STEAM','STEAM project'], robotics:['Robótica','Robotics'], ai:['Inteligencia artificial','Artificial intelligence'],
    entrepreneurship:['Emprendimiento','Entrepreneurship'], international:['Colaboración internacional','International collaboration'], academy:['Stars Academy','Stars Academy'],
  },
  origin:{official:['Oficial de CODED','Official CODED'], external:['Externa verificada','Verified external'], proposal:['Propuesta por revisar','Proposal to review']},
  format:{online:['En línea','Online'],inPerson:['Presencial','In person'],hybrid:['Híbrida','Hybrid'],unspecified:['Sin información','Unspecified']},
  language:{es:['Español','Spanish'],en:['Inglés','English'],pt:['Portugués','Portuguese'],multiple:['Varios idiomas','Multiple languages'],other:['Otro idioma','Other language'],unspecified:['Sin información','Unspecified']},
  cost:{unknown:['Sin información confirmada','No confirmed cost'],free:['Gratuita','Free'],paid:['Tiene costo','Paid']},
  status:{draft:['Borrador','Draft'],published:['Abierta','Open'],closed:['Cerrada','Closed'],archived:['Archivada','Archived']},
} as const

export function labelFor(value: readonly [string,string], language: UiLanguage) { return value[language === 'en' ? 1 : 0] }

const problems: Record<OpportunityIssue, readonly [string,string]> = {
  invalid:['Revisa los campos del formulario.','Check the form fields.'],
  invalidTitle:['El título debe tener entre 4 y 120 caracteres.','The title must have between 4 and 120 characters.'],
  invalidLink:['Usa enlaces HTTPS de sitios públicos, sin usuario ni contraseña.','Use HTTPS links to public sites, without a username or password.'],
  invalidDate:['Revisa las fechas y la zona horaria.','Check the dates and time zone.'],
  invalidCost:['Para publicar un costo, indica un importe positivo y una moneda válida.','To publish a cost, enter a positive amount and a valid currency.'],
  invalidSource:['Completa la descripción, el organizador y ambos enlaces. Para una oportunidad oficial, la fuente debe estar en un sitio de CODED.','Enter the description, organizer, and both links. An official opportunity must use a CODED website as its source.'],
  verificationNeeded:['Elige un origen aprobado, anota cómo lo verificaste y confirma la revisión antes de publicar.','Choose an approved origin, record how you verified it, and confirm the review before publishing.'],
  expiredDeadline:['La fecha límite ya pasó en la zona indicada.','The deadline has passed in the selected time zone.'],
  forbidden:['Esta acción requiere permiso de coordinación.','This action requires coordination access.'],
  noSession:['Inicia sesión para continuar.','Sign in to continue.'],
  notFound:['Ya no se encuentra esta oportunidad.','This opportunity is no longer available.'],
  stale:['Otra persona actualizó esta oportunidad. Vuelve a abrir el editor para ver sus cambios.','Someone updated this opportunity. Reopen the editor to see their changes.'],
  transitionDenied:['Revisa el estado antes de aplicar el cambio.','Check the status before making this change.'],
  unavailable:['No pudimos confirmar la operación. Revisa tu conexión antes de reintentar.','We couldn’t confirm the operation. Check your connection before trying again.'],
}
export function explainOpportunityIssue(error: string, language: UiLanguage) {
  return labelFor(Object.hasOwn(problems,error) ? problems[error as OpportunityIssue] : problems.unavailable, language)
}
export function opportunityStatusLabel(status: OpportunityStatus, language: UiLanguage) {
  return labelFor(opportunityLabels.status[status],language)
}
