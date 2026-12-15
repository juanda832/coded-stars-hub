import { parseVideoSource, type VideoProgram, type VideoPublication } from './audiovisual.ts'

// Verified watch pages. Keep provider requests out of the Hub until the reader opens a link.
const links: ReadonlyArray<{
  id:string; url:string; program:VideoProgram|''; title:string; en:string; es:string; attribution:string
  duration:number; thumbnail:string; captions:'en'|'es'; category:'experience'|'story'|'destination'
}> = [
  {"id": "orlando", "url": "https://www.youtube.com/watch?v=bh0uaHpQn9A", "program": "Orlando", "title": "CODED Orlando 2026", "duration": 135, "thumbnail": "orlando-atlantis-exterior-v1", "es": "Un recorrido por la edición de Orlando de 2026.", "en": "A look back at the 2026 Orlando edition.", "attribution": "CODED | Coding Education", "captions": "en", "category": "experience"},
  {"id": "europe", "url": "https://www.youtube.com/watch?v=u2YrDbswN-E", "program": "London", "title": "CODED STEAM in UK!", "duration": 130, "thumbnail": "europe-oxford-v1", "es": "La STEAM League en el Reino Unido, desde la mirada de CODED.", "en": "CODED looks back at the UK STEAM League.", "attribution": "CODED | Coding Education", "captions": "en", "category": "experience"},
  {"id": "tokyo", "url": "https://www.youtube.com/watch?v=xXVRsuYtzIY", "program": "Tokyo", "title": "Coded Tokyo STEAM Championship", "duration": 153, "thumbnail": "tokyo-shibuya-night-v1", "es": "El campeonato de Tokio desde el canal de CODED.", "en": "The Tokyo championship on the CODED channel.", "attribution": "CODED | Coding Education", "captions": "en", "category": "experience"},
  {"id": "kennedy", "url": "https://www.youtube.com/watch?v=mog9IyT0CPU", "program": "Orlando", "title": "NASA’s Artemis I Launch Set to Make History", "duration": 80, "thumbnail": "orlando-atlantis-exterior-v1", "es": "Los preparativos para el lanzamiento de Artemis I desde el Centro Espacial Kennedy.", "en": "Preparing to launch Artemis I at Kennedy Space Center.", "attribution": "NASA", "captions": "en", "category": "destination"},
  {"id": "orlando-league", "url": "https://www.youtube.com/watch?v=eLflF74pC6Q", "program": "Orlando", "title": "STEAM League Orlando", "duration": 167, "thumbnail": "orlando-atlantis-exterior-v1", "es": "La STEAM League de Orlando. Fíjate en cómo los equipos presentan sus ideas.", "en": "The Orlando STEAM League. Notice how teams share their ideas.", "attribution": "CODED | Coding Education", "captions": "en", "category": "experience"},
  {"id": "london-league", "url": "https://www.youtube.com/watch?v=xB2gPxYOYxM", "program": "London", "title": "CODED STEAM League Europe Recap!", "duration": 269, "thumbnail": "europe-oxford-v1", "es": "Resumen de la STEAM League europea publicado en 2024.", "en": "A look at the European STEAM League published in 2024.", "attribution": "CODED | Coding Education", "captions": "en", "category": "experience"},
  {"id": "tokyo-league", "url": "https://www.youtube.com/watch?v=ORPi8lX0kJ4", "program": "Tokyo", "title": "TOKYO STEAM CHAMPIONSHIP", "duration": 49, "thumbnail": "tokyo-shibuya-night-v1", "es": "Un vistazo de 49 segundos al campeonato STEAM de Tokio.", "en": "A 49-second look at Tokyo’s STEAM championship.", "attribution": "CODED | Coding Education", "captions": "en", "category": "experience"},
  {"id": "artemis-recap", "url": "https://www.youtube.com/watch?v=mYTvg2abusc", "program": "Orlando", "title": "Artemis I Launches to the Moon (Official NASA Recap)", "duration": 168, "thumbnail": "orlando-atlantis-exterior-v1", "es": "El lanzamiento de Artemis I visto por la NASA.", "en": "NASA looks back at the launch of Artemis I.", "attribution": "NASA", "captions": "en", "category": "destination"},
  {"id": "paris", "url": "https://www.youtube.com/watch?v=svC_8Qg5KYM", "program": "London", "title": "CODED STEAM in Paris", "duration": 130, "thumbnail": "europe-oxford-v1", "es": "Archivo europeo de CODED en París. Las actividades cambian según la edición.", "en": "CODED’s European archive in Paris. Activities vary by edition.", "attribution": "CODED | Coding Education", "captions": "en", "category": "experience"},
  {"id": "languages", "url": "https://www.youtube.com/watch?v=ZsRTSLLKYhY", "program": "", "title": "Joey Rudoler: What is a large language model and why should I care?", "duration": 2494, "thumbnail": "", "es": "Joey Rudoler explica qué es un modelo de lenguaje y por qué importa.", "en": "Joey Rudoler explains what a large language model is and why it matters.", "attribution": "CODED | Coding Education", "captions": "en", "category": "experience"},
  {"id": "future", "url": "https://www.youtube.com/watch?v=v_TlRv9_vE8", "program": "", "title": "STEAM for a Sustainable Future", "duration": 1064, "thumbnail": "", "es": "Una charla sobre sostenibilidad y aprendizaje STEAM.", "en": "A talk about sustainability and STEAM learning.", "attribution": "CODED | Coding Education", "captions": "es", "category": "experience"},
  {"id": "learning", "url": "https://www.youtube.com/watch?v=f-XWsnd0ZFU", "program": "", "title": "STEAM Learning at CODED", "duration": 93, "thumbnail": "", "es": "Una introducción al aprendizaje STEAM en CODED.", "en": "An introduction to STEAM learning at CODED.", "attribution": "CODED | Coding Education", "captions": "en", "category": "experience"},
  {"id": "coding", "url": "https://www.youtube.com/watch?v=Idu4iOjLdJI", "program": "", "title": "CODED Testimonials - About Coding", "duration": 142, "thumbnail": "", "es": "Testimonios sobre programación publicados por CODED.", "en": "Reflections on programming published by CODED.", "attribution": "CODED | Coding Education", "captions": "en", "category": "story"},
  {"id": "culture", "url": "https://www.youtube.com/watch?v=jzoKBXgpVZo", "program": "", "title": "Cultural Experience", "duration": 117, "thumbnail": "", "es": "Otra mirada a las experiencias culturales en los programas de CODED.", "en": "A look at cultural experiences in CODED programs.", "attribution": "CODED | Coding Education", "captions": "en", "category": "experience"},
]

export const editorialVideos: VideoPublication[] = links.map((item, index) => {
  const date = index < 4 ? '2026-12-10T00:00:00.000Z' : '2026-12-14T00:00:00.000Z'
  const external = item.attribution === 'NASA'
  return {
    id:'editorial-video-'+item.id, title:item.title, body:item.es, audience:'all', status:'published',
    authorId:'', authorName:'CODED Stars Hub', updatedByName:'CODED Stars Hub',
    createdAt:date, updatedAt:date, version:1,
    video:{source:parseVideoSource(item.url)!, attribution:item.attribution,
      permission:'Enlace al canal original. La imagen de referencia pertenece al catálogo acreditado del Hub.',
      permissionConfirmed:true, category:item.category,program:item.program,
      language:external?'en':'unknown', captions:item.captions,thumbnail:item.thumbnail,
      origin:external?'external':'coded',embed:false,featured:index<3,order:(index+1)*10,
      englishDescription:item.en,duration:item.duration},
  }
})
