import type {ExperienceProgram} from './program-experiences'
import type {projectCategories} from './projects'

type Pair = readonly [string,string]
type Stop = {city:Pair,focus:Pair,prompt:Pair,longitude:number,latitude:number,source:string,photo:string}

// City centres for orientation. These are not student locations or travel records.
export const stops:Record<ExperienceProgram, Stop> = {
 Orlando: {
  city:['Orlando','Orlando'],longitude:-81.38,latitude:28.54,photo:'crew-three',
  focus:['Diseñar una colonia espacial','Designing a space colony'],
  prompt:['Al imaginar una colonia espacial, ¿qué problema resolverías primero con tu equipo?','Imagine a space colony. What problem would you tackle first with your team?'],
  source:'https://codingeducation.us/about-our-programs/',
 },
 London:{
  city:['Londres','London'],longitude:-0.12,latitude:51.51,photo:'thames',
  focus:['Un portafolio para un reto real','A portfolio for a real challenge'],
  prompt:['Si tu portafolio contara cómo cambió una idea, ¿qué primer intento mostrarías?','If your portfolio showed how an idea changed, which first attempt would you include?'],
  source:'https://codingeducation.us/program/europe-steam-league-2027/',
 },
 Tokyo:{
  city:['Tokio','Tokyo'],longitude:139.69,latitude:35.69,photo:'skytree',
  focus:['Tecnología para tu comunidad','Technology for your community'],
  prompt:['¿Qué problema de tu barrio intentarías resolver con tecnología? ¿A quién escucharías primero?','Which local problem would you try to solve with technology? Who would you listen to first?'],
  source:'https://codingeducation.us/program/tokyo-steam-championship/',
 }
}

export const milestones = [
 {year:'2023',label:['La vuelta a casa','Returning home'],summary:['En su crónica de Orlando, CODED describe una comunidad que sigue aprendiendo después del viaje.','In its Orlando story, CODED describes a community that keeps learning after the trip.'],source:'https://codingeducation.us/behind-the-scenes-how-coded-transforms-an-orlando-experience-into-an-unforgettable-memory/'},
 {year:'2024',label:['Del taller al proyecto','From workshop to project'],summary:['CODED cuenta cómo los equipos combinan talleres, tecnología y colaboración para presentar una solución.','CODED describes how teams bring together workshops, technology and collaboration to present a solution.'],source:'https://codingeducation.us/the-magic-of-coded-what-makes-our-programs-so-special/'}
] as const

export function point(id:ExperienceProgram){
 const {longitude,latitude}=stops[id]
 return {left:(longitude+180)/360*100+'%',top:(90-latitude)/180*100+'%'}
}

export const projectPhotos:Record<typeof projectCategories[number], string>={
 ai:'chip',computerScience:'pi',robotics:'robot-control',engineering:'engineer',sustainability:'electric-flight',
 research:'alma',entrepreneurship:'prototype',web:'hackathon',education:'workshop',steam:'makerspace',
}
