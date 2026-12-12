export const shareTemplates = ['jdp','activities','opportunities','hub'] as const
export type ShareTemplate = typeof shareTemplates[number]
const url='https://coded-stars-beta.vercel.app/'
const destinations:Record<ShareTemplate,string>={jdp:'#/reuniones',activities:'#/academia?vista=talleres',opportunities:'#/oportunidades',hub:''}
const spanish:Record<ShareTemplate,string>={
  jdp:'Hola, ya puedes revisar las reuniones y solicitudes en el Hub. Si tienes disponibilidad, entra y elige una JDP.',
  activities:'Hola, revisa el calendario de actividades y talleres del Hub para conocer lo que esté disponible.',
  opportunities:'Hola, en el Hub puedes ver las oportunidades publicadas y cómo participar.',
  hub:'Hola, te comparto el enlace de CODED Stars Hub para que puedas revisar tu espacio y las novedades.',
}
const english:Record<ShareTemplate,string>={
  jdp:'Hi! You can now review meetings and applications in the Hub. If you are available, open it and choose a JDP.',
  activities:'Hi! Check the Hub activities and workshops calendar to see what is available.',
  opportunities:'Hi! In the Hub, you can see published opportunities and how to take part.',
  hub:'Hi! Here is the link to CODED Stars Hub. Open it to review your workspace and updates.',
}
export function shareMessage(template: ShareTemplate, language: string) {
  return (language==='en'?english:spanish)[template]+'\n\n'+url+destinations[template]
}
export function whatsappHref(message: string) {
  return 'https://wa.me/?text='+encodeURIComponent(message)
}
