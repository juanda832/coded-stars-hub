/** UI-only helpers: search explicit content, not user behaviour or sensitive profiles. */
export function normalizeAcademySearch(value:string) {
 return value.normalize('NFKD').replace(/\p{Diacritic}/gu,'').toLowerCase().trim().replace(/\s+/g,' ')
}
export function matchesAcademySearch(query:string,fields:ReadonlyArray<string|undefined|null>) {
 const terms=normalizeAcademySearch(query).split(' ').filter(Boolean)
 if(!terms.length)return true
 const text=normalizeAcademySearch(fields.filter(Boolean).join(' '))
 return terms.every(term=>text.includes(term))
}
export function activityListPriority(item:{status:string;startsAt:string;own?:{status:string}},now:number) {
 // Put genuinely upcoming activities first. Preserve all historical entries.
 const upcoming=item.status==='published'&&Date.parse(item.startsAt)>now
 if(upcoming&&item.own?.status==='confirmed') return 0
 if(upcoming&&item.own?.status==='pending') return 1
 if(upcoming)return 2
 return item.status==='draft'?3:4
}
export function participationChoiceLabel(value:string,language:string) {
 const english:Record<string,string>={
  'Un horario que me funcione':'A time that works for me',
  'Enterarme con más tiempo':'Earlier notice',
  'Temas que me interesen':'Topics I care about',
  'Saber cómo será la reunión':'Knowing what to expect in the meeting',
 }
 return language==='en'?english[value]??value:value
}
/** Reject browser-normalized dates (e.g. a missing hour during a DST change). */
export function parseLocalMinute(value:string):Date|null {
 if(!/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(value))return null
 const date=new Date(value)
 if(!Number.isFinite(date.getTime()))return null
 const local=new Date(date.getTime()-date.getTimezoneOffset()*60000).toISOString().slice(0,16)
 return local===value?date:null
}
