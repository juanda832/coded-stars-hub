import type { Meeting, StarProfile } from './types'
export const profiles: StarProfile[] = [
 {userId:'star-1',name:'Alex Rivera',initials:'AR',languages:['Español','English'],programs:['Orlando'],availability:'Tardes y fines de semana · La Paz',experience:'Compartió su experiencia en una JDP de Orlando.',history:[{meetingId:'m5',title:'JDP · Experiencias en Orlando',date:'2026-10-15',outcome:'Testimonio compartido'}],internalNotes:'Prefiere recibir las indicaciones con anticipación.'},
 {userId:'star-2',name:'Valentina Sol',initials:'VS',languages:['Español','Português'],programs:['Orlando','London'],availability:'Fines de semana · São Paulo',experience:'Primera solicitud de JDP. Participó en dos programas.',history:[],internalNotes:'Le interesa empezar acompañada por el anfitrión.'},
 {userId:'star-3',name:'Nicolás Prado',initials:'NP',languages:['Español','English'],programs:['Tokyo'],availability:'Lunes y miércoles por la tarde · Madrid',experience:'Dos testimonios en reuniones sobre Tokio.',history:[{title:'JDP · Vida académica en Tokio',date:'2026-10-10',outcome:'Testimonio compartido'},{title:'JDP · Experiencia estudiantil en Tokio',date:'2026-09-26',outcome:'Asistió; no tuvo oportunidad de hablar'}],internalNotes:'Experiencia académica y trabajo en equipo.'},
 {userId:'star-4',name:'Camila Luna',initials:'CL',languages:['English','Português'],programs:['London'],availability:'Martes y jueves · São Paulo',experience:'Un testimonio sobre la experiencia en Londres.',history:[{title:'JDP · Vivir la experiencia Londres',date:'2026-10-12',outcome:'Testimonio compartido'}],internalNotes:'Disponibilidad declarada pendiente de revisar para esta reunión.'},
]
export const testimonyAgenda = [
 'El anfitrión presenta el programa e introduce al Star.',
 'El Star comparte su experiencia personal.',
 'El anfitrión agradece el testimonio y continúa o cierra la reunión.',
]

export function seedMeetings():Meeting[]{
 const at=(days:number,hour:number)=>{const d=new Date();d.setUTCDate(d.getUTCDate()+days);d.setUTCHours(hour,0,0,0);return d.toISOString()}
 return [
 {id:'m1',title:'JDP · Descubre Orlando',program:'Orlando',language:'Español',startsAt:new Date(Date.now()+90*60000).toISOString(),duration:60,host:'Sofía Méndez',hostId:'host-1',capacity:1,status:'scheduled',description:'Comparte lo que viviste en los parques, la NASA y con tu grupo durante la experiencia Orlando.',takeaway:'Tu testimonio ayuda a las familias a conocer el programa desde la experiencia de un estudiante.',agenda:testimonyAgenda,hostNote:'Si quedas confirmado, el anfitrión acordará contigo el turno del testimonio.',color:'peach'},
 {id:'m2',title:'JDP · La experiencia Tokio',program:'Tokyo',language:'Español',startsAt:at(2,19),duration:60,host:'Sofía Méndez',hostId:'host-1',capacity:1,status:'scheduled',description:'Ayuda a nuevas familias a entender cómo se vive el programa en Tokio.',takeaway:'Puedes compartir lo que aprendiste, lo que te sorprendió y cómo fue la experiencia académica.',agenda:testimonyAgenda,hostNote:'Coordinación revisará todas las solicitudes. Si te selecciona, te compartiremos las indicaciones para tu testimonio.',color:'purple'},
 {id:'m3',title:'JDP · Descubre Londres',program:'London',language:'English',startsAt:at(4,18),duration:45,host:'Sofía Méndez',hostId:'host-1',capacity:1,status:'scheduled',description:'Comparte tu experiencia de Londres en una reunión con familias de habla inglesa.',takeaway:'Tu mirada personal ayuda a las familias a imaginar la experiencia del programa.',agenda:testimonyAgenda,hostNote:'El testimonio será en inglés. El equipo revisará idioma, experiencia y disponibilidad al asignar el único lugar.',color:'blue'},
 {id:'m4',title:'JDP · Orlando en portugués',program:'Orlando',language:'Português',startsAt:at(8,21),duration:60,host:'Sofía Méndez',hostId:'host-1',capacity:1,status:'scheduled',description:'Cuenta tus recuerdos de los parques, la NASA y tu grupo de Orlando a familias que hablan portugués.',takeaway:'Puedes compartir tu experiencia personal con las familias.',agenda:testimonyAgenda,hostNote:'Coordinaremos contigo el momento del testimonio. Escribe al anfitrión si necesitas confirmar tu turno.',color:'green'},
 {id:'m5',title:'JDP · Experiencias en Orlando',program:'Orlando',language:'Español',startsAt:at(-3,19),duration:60,host:'Sofía Méndez',hostId:'host-1',capacity:1,status:'completed',description:'Un encuentro para compartir la experiencia de Orlando con nuevas familias.',color:'purple'},
 ]
}
