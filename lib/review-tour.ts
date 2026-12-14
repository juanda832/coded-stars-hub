import type { Role } from './types.ts'
import { routeHash } from './navigation.ts'
export type ReviewTour = 'star'|'institutional'
type Step={section:string;view?:string;title:[string,string];hint:[string,string]}
const starSteps:Step[]=[
 {section:'Inicio',title:['Tu próximo paso','Your next step'],hint:['Comprueba la JDP y explora tus compromisos y los temas que elegiste.','Check your JDP, commitments and chosen interests.']},
 {section:'Oportunidades',title:['Encuentra una oportunidad','Discover an opportunity'],hint:['Lee la fuente, el plazo y los requisitos. Todo ejemplo de convocatoria está marcado como ficticio.','Read the source, deadline and requirements. Any sample opportunity is marked fictional.']},
 {section:'Academia',title:['Explora Academia','Explore Academy'],hint:['Mira talleres, tu proyecto y recursos.','Browse workshops, your project and resources.']},
 {section:'Academia',view:'Recursos',title:['Biblioteca académica','Academic library'],hint:['Abre un recurso y comprueba su fuente y el idioma.','Open a resource and check its source and language.']},
 {section:'Publicaciones',title:['Comunidad y experiencias','Community and experiences'],hint:['Abre «Videos y experiencias». Los videos solo se cargan cuando los abres.','Open “Videos and experiences”. Videos load only when you open them.']},
 {section:'Mi trayectoria',title:['Tu trayectoria','Your journey'],hint:['Consulta tu registro privado de ejemplo y cómo exportarlo.','See your fictional private record and how to export it.']},
 {section:'Constancias de demostración',title:['Reconocimiento de ejemplo','Sample recognition'],hint:['Revisa cómo se comprueba una constancia ficticia. No tiene validez oficial.','Review how to verify a sample record. It is not an official credential.']},
 {section:'Mi cuenta',title:['Instala el Hub','Install the Hub'],hint:['Encuentra instalación, idioma, calendario y avisos opcionales.','Find installation, language, calendar and optional alerts.']},
]
const institutionalSteps:Step[]=[
 {section:'Inicio',title:['Coordina lo urgente','Coordinate priorities'],hint:['Revisa tareas reales del espacio ficticio, sin avisos inventados.','Review tasks from the fictional workspace, with no artificial alerts.']},
 {section:'Academia',view:'Talleres',title:['Talleres y actividades','Workshops and activities'],hint:['Abre el ejemplo de taller, revisa cupos, solicitudes y asistencia.','Open the fictional workshop; review places, applications and attendance.']},
 {section:'Academia',view:'Proyectos',title:['Proyectos internacionales','International projects'],hint:['Consulta equipo autorizado, hitos y tareas ficticias.','Review the fictional authorized team, milestones and tasks.']},
 {section:'Academia',view:'Generaciones',title:['Generaciones','Generations'],hint:['Comprueba cómo se organiza información verificada y declarada.','Check how verified and declared records are organized.']},
 {section:'Academia',view:'Recursos',title:['Biblioteca','Library'],hint:['Revisa fuentes originales y estado de los materiales.','Review original sources and resource status.']},
 {section:'Academia',view:'Encuestas',title:['Escucha a los Stars','Listen to Stars'],hint:['Consulta la encuesta ficticia y las reglas de confidencialidad.','Review the fictional survey and confidentiality limits.']},
 {section:'Oportunidades',title:['Gestiona oportunidades','Manage opportunities'],hint:['Revisa el estado, las fechas y los requisitos de una convocatoria de ejemplo.','Review the status, dates and requirements of a sample opportunity.']},
 {section:'Publicaciones',title:['Publicaciones del equipo','Team announcements'],hint:['Revisa los borradores y el público de cada publicación.','Review drafts and the audience for each post.']},
 {section:'Estadísticas',title:['Informe institucional','Institutional report'],hint:['Abre el informe por período: las cifras pertenecen al ejemplo, no a un piloto real.','Open the period report: figures belong to the example, not a real pilot.']},
]
export function permittedReviewTour(value:unknown,role:Role):ReviewTour|undefined {
 return value==='star'&&role==='star'||value==='institutional'&&role==='admin'?value:undefined
}
export function reviewTourSteps(tour:ReviewTour){return tour==='star'?starSteps:institutionalSteps}
export function reviewTourPosition(tour:ReviewTour,hash:string){return reviewTourSteps(tour).findIndex(step=>routeHash(step.section,step.view)===hash)}
