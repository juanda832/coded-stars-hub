import type { Role } from './types'
const routes:Record<string,{slug:string;roles:Role[]}>= {
 'Revisión beta':{slug:'revision-beta',roles:['admin','host','star']},
 Cuentas:{slug:'cuentas',roles:['admin']},
 Asistente:{slug:'asistente',roles:['star','host','admin']},
 Publicaciones:{slug:'publicaciones',roles:['star','host','admin']},
 Oportunidades:{slug:'oportunidades',roles:['star','host','admin']},
 Academia:{slug:'academia',roles:['star','admin','host']},
 'Mi trayectoria':{slug:'mi-trayectoria',roles:['star']},
 'Revisar trayectoria':{slug:'revisar-trayectoria',roles:['admin']},
 'Constancias de demostración':{slug:'constancias-demo',roles:['star','admin']},
 'Mi cuenta':{slug:'mi-cuenta',roles:['star','host','admin']},
 Inicio:{slug:'inicio',roles:['star','host','admin']},
 Reuniones:{slug:'reuniones',roles:['star','host','admin']},
 Mensajes:{slug:'mensajes',roles:['star','host','admin']},
 'Mis solicitudes':{slug:'mis-solicitudes',roles:['star']},
 Preparación:{slug:'preparacion',roles:['star']},
 'Mi experiencia':{slug:'mi-experiencia',roles:['star']},
 Participante:{slug:'participante',roles:['host']},
 Resultados:{slug:'resultados',roles:['host']},
 Solicitudes:{slug:'solicitudes',roles:['admin']},
 Seguimiento:{slug:'seguimiento',roles:['admin']},
 Estadísticas:{slug:'estadisticas',roles:['admin']},
}
const academyViews:Record<string,string>={Talleres:'talleres',Recursos:'recursos',Proyectos:'proyectos',Generaciones:'generaciones',Encuestas:'encuestas',Mentorías:'mentorias'}
const messageViews:Record<string,string>={Novedades:'novedades',Preguntas:'preguntas',Indicaciones:'indicaciones'}
const applicationViews:Record<string,string>={'En revisión':'revision',Confirmadas:'confirmadas',Historial:'historial',Todas:'todas'}
// Only known Hub destinations are retained across the dedicated sign-in page.
// They are resolved against the authenticated role before navigation resumes.
export function isHubHashRoute(hash:string) {
 const slug=hash.replace(/^#\/?/,'').split('?')[0]
 return Object.values(routes).some(route=>route.slug===slug)
}
export function routeHash(section:string,view='') {
 const route=Object.hasOwn(routes,section)?routes[section]:routes.Inicio
 const views=section==='Mensajes'?messageViews:section==='Mis solicitudes'?applicationViews:section==='Academia'?academyViews:{}
 return '#/'+route.slug+(Object.hasOwn(views,view)?'?vista='+views[view]:'')
}
export function readRoute(hash:string,role:Role) {
 const [slug,search='']=hash.replace(/^#\/?/,'').split('?')
 const section=Object.entries(routes).find(([,route])=>route.slug===slug&&route.roles.includes(role))?.[0]||'Inicio'
 const value=new URLSearchParams(search).get('vista')
 const views=section==='Mensajes'?messageViews:section==='Mis solicitudes'?applicationViews:section==='Academia'?academyViews:{}
 let view=Object.entries(views).find(([,slug])=>slug===value)?.[0]||''
 if(section==='Academia'&&role==='host'&&!['Recursos','Encuestas'].includes(view))view=''
 return {section,view}
}

/** Group only the existing authorized routes. Labels are headings, not competing
 * destination pages, so bookmarks and old links continue to resolve. */
export type HubNavGroup = {id:string;heading?:[string,string];sections:string[];collapse?:boolean;defaultOpen?:boolean}
export function hubNavGroups(role:Role,{reviewing=false,demoRecords=false}={}):HubNavGroup[]{
 const overview={id:'overview',sections:['Inicio','Mensajes']}
 const account=['Mi cuenta','Asistente','Revisión beta',...(demoRecords&&role==='star'?['Constancias de demostración']:[])]
 if(role==='star')return [
  overview,
  {id:'participation',heading:['Participar','Participate'],sections:['Reuniones','Mis solicitudes','Preparación','Mi experiencia'],collapse:true,defaultOpen:true},
  {id:'learning',sections:['Academia','Mi trayectoria']},
  {id:'community',heading:['Comunidad','Community'],sections:['Oportunidades','Publicaciones'],collapse:true},
  {id:'account',heading:['Cuenta y ayuda','Account and help'],sections:account,collapse:true},
 ]
 if(role==='host')return [
  overview,
  {id:'meetings',heading:['Mis JDP','My JDPs'],sections:['Reuniones','Participante','Resultados'],collapse:true,defaultOpen:true},
  {id:'learning',sections:['Academia']},
  {id:'community',heading:['Comunidad','Community'],sections:['Oportunidades','Publicaciones'],collapse:true},
  {id:'account',heading:['Cuenta y ayuda','Account and help'],sections:account,collapse:true},
 ]
 return [
  overview,
  {id:'coordination',heading:['Coordinar JDP','Coordinate JDPs'],sections:['Reuniones','Solicitudes','Seguimiento'],collapse:true,defaultOpen:true},
  {id:'learning',sections:['Academia']},
  {id:'community',heading:['Comunidad','Community'],sections:['Oportunidades','Publicaciones'],collapse:true},
  {id:'management',heading:['Gestión y resultados','Management and outcomes'],sections:['Estadísticas','Revisar trayectoria',...(!reviewing?['Cuentas']:[]),'Revisión beta',...(demoRecords?['Constancias de demostración']:[])],collapse:true,defaultOpen:!reviewing},
  {id:'account',heading:['Cuenta y ayuda','Account and help'],sections:['Mi cuenta','Asistente'],collapse:true},
 ]
}
export function academySearchViews(role:Role,demoRecords:boolean):string[]{
 if(role==='host')return ['Recursos','Encuestas']
 return ['Talleres','Proyectos','Recursos','Generaciones','Encuestas',...(demoRecords||role==='admin'?['Mentorías']:[])]
}
