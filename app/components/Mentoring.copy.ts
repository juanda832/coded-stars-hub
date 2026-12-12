import { uiLanguage } from '@/lib/ui-language'

const copy = {
  localTime:['Hora local de este dispositivo','Local time on this device'], offline:['Sin conexión. No se envió el cambio.','Offline. The change was not sent.'],
  heading:['Mentorías supervisadas','Supervised mentoring'],
  demo:['Demostración · pendiente de aprobación institucional','Demonstration · pending institutional approval'],
  intro:['Explora un posible recorrido con perfiles ficticios. Toda decisión corresponde a coordinación. No es un programa de mentorías activo.','Explore a possible workflow with fictional profiles. All decisions remain with coordination. This is not an active mentoring program.'],
  blocked:['Esta herramienta solo está disponible en el recorrido ficticio. No incorpora mentores reales ni permite contacto directo.','This tool is available only in the fictional review journey. It does not enroll real mentors or enable direct contact.'],
  safe:['Usa únicamente información inventada. No escribas nombres, direcciones, teléfonos, correos, redes sociales, enlaces ni otros datos personales.','Use fictional information only. Do not enter names, addresses, phone numbers, email, social media, links or other personal information.'],
  newMentor:['Registrar mentor ficticio','Register mock mentor'], editMentor:['Editar perfil ficticio','Edit mock profile'], refresh:['Actualizar','Refresh'], loading:['Cargando…','Loading…'],
  previous:['Anterior','Previous'], next:['Siguiente','Next'], of:['de','of'],
  rosterPages:['Páginas de perfiles ficticios','Mock profile pages'], requestPages:['Páginas de solicitudes','Request pages'],
  roster:['Perfiles ficticios autorizados','Authorized mock profiles'], emptyRoster:['Aún no hay perfiles ficticios registrados.','No mock profiles have been registered yet.'],
  mentorPrefix:['Mentor de prueba','Mock mentor'], availability:['Disponibilidad ficticia','Mock availability'], area:['Área de experiencia','Area of expertise'], modality:['Modalidad','Format'],
  programming:['Programación','Programming'], ai:['Inteligencia artificial','Artificial intelligence'], engineering:['Ingeniería','Engineering'], entrepreneurship:['Emprendimiento','Entrepreneurship'], leadership:['Liderazgo','Leadership'], research:['Investigación','Research'], competitions:['Competencias internacionales','International competitions'], academics:['Desarrollo académico','Academic development'],
  online:['Virtual supervisada','Supervised online'], onsite:['Presencial supervisada','Supervised in person'], hybrid:['Híbrida supervisada','Supervised hybrid'],
  active:['Autorizado en demo','Authorized in demo'], archived:['Archivado','Archived'],
  edit:['Editar','Edit'], archive:['Archivar','Archive'], cancel:['Cancelar','Cancel'], save:['Guardar','Save'], close:['Cerrar','Close'],
  requests:['Solicitudes y seguimiento','Requests and follow-up'], myRequests:['Mis solicitudes de prueba','My practice requests'], emptyRequests:['Aún no hay solicitudes de mentoría.','There are no mentoring requests yet.'],
  request:['Solicitar mentoría','Request mentoring'], requestTarget:['Solicitud para','Request for'], objective:['Objetivo de prueba','Practice objective'], objectiveHint:['¿Qué te gustaría aprender o practicar?','What would you like to learn or practice?'],
  requested:['Pendiente de revisión','Pending review'], confirmed:['Confirmada por coordinación','Confirmed by coordination'], declined:['No seleccionada','Not selected'], withdrawn:['Retirada','Withdrawn'], cancelled:['Cancelada','Canceled'], completed:['Completada · demo','Completed · demo'],
  confirm:['Confirmar y agendar','Confirm and schedule'], decline:['No seleccionar','Do not select'], reschedule:['Reprogramar','Reschedule'], cancelSession:['Cancelar sesión','Cancel session'],
  schedule:['Fecha y hora de la sesión (zona de tu dispositivo)','Session date and time (your device time zone)'], duration:['Duración (minutos)','Duration (minutes)'], agenda:['Agenda supervisada de prueba','Mock supervised agenda'],
  noContact:['Coordinación supervisaría la sesión y gestionaría los accesos por vías autorizadas. El Hub no intercambia datos de contacto.','Coordination would supervise the session and manage access through authorized channels. The Hub does not share contact details.'],
  result:['Resultado ficticio','Mock outcome'], complete:['Registrar resultado','Record outcome'], evaluate:['Evaluar mentoría de prueba','Evaluate practice mentoring'], rating:['Valoración (1–5)','Rating (1–5)'], comment:['Comentario opcional','Optional comment'],
  withdraw:['Retirar solicitud','Withdraw request'], saved:['Cambios guardados en el recorrido de prueba.','Changes saved in the review journey.'],
  pendingHint:['No se puede archivar un perfil con solicitudes abiertas.','A profile cannot be archived while requests are open.'],
  archiveConfirm:['¿Archivar este perfil ficticio?','Archive this mock profile?'], declineConfirm:['¿Quedará la solicitud sin confirmar?','Leave the request unconfirmed?'], withdrawConfirm:['¿Retirar esta solicitud ficticia?','Withdraw this mock request?'], cancelConfirm:['¿Cancelar la sesión ficticia?','Cancel the mock session?'],
  mentor_demo_only:['Esta acción solo está habilitada en el recorrido ficticio.','This action is only available in the fictional review journey.'],
  mentor_private_text:['No incluyas datos de contacto, enlaces ni información privada. Usa solo información ficticia.','Do not enter contact details, links or private information. Use fictional information only.'],
  invalid_mentor:['Revisa los campos, la longitud de los textos y la fecha. Elige una fecha futura en el próximo año.','Check the fields, text lengths and date. Choose a future date within the next year.'],
  mentor_conflict:['El estado cambió o la operación no está disponible. Actualiza la lista.','The status changed or the action is unavailable. Refresh the list.'],
  mentor_forbidden:['Solo coordinación puede realizar esta operación.','Only coordination may perform this action.'],
  mentor_unavailable:['No se encuentra el perfil o solicitud.','The profile or request could not be found.'],
  mentor_pending:['Existen solicitudes abiertas. Revisa o retira las solicitudes pendientes antes de continuar.','There are open requests. Review or withdraw pending requests before continuing.'],
  mentor_overlap:['Hay otra sesión confirmada que coincide con el horario del Star o el mentor.','Another confirmed session overlaps with the Star or mentor schedule.'],
  mentor_limit:['Se alcanzó el límite de registros del recorrido ficticio.','The mock record limit has been reached.'],
  sign_in:['Inicia sesión para continuar.','Sign in to continue.'],
  unavailable:['No se pudo completar la operación. Intenta de nuevo.','The action could not be completed. Try again.'],
} as const

export function mentoringText(key:string):string {
  return Object.hasOwn(copy,key) ? copy[key as keyof typeof copy][uiLanguage()==='en'?1:0] : copy.unavailable[uiLanguage()==='en'?1:0]
}
