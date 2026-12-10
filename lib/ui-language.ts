export type UiLanguage = 'es' | 'en'
export type UiCatalog = Readonly<Record<string, string>>

export const UI_LANGUAGE_COOKIE = 'coded-language'

export function readUiLanguage(value: string | null | undefined): UiLanguage {
  return value === 'en' ? 'en' : 'es'
}

export function uiLanguage(): UiLanguage {
  return typeof document === 'undefined' ? 'es' : readUiLanguage(document.documentElement.lang)
}

export function createUiCopy(catalog?: UiCatalog) {
  function text(source: string): string {
    return catalog && Object.hasOwn(catalog, source) ? catalog[source] : source
  }

  function phrase(source: string, values: readonly unknown[]): string {
    return text(source).replace(/\{(\d+)\}/g, (marker, index: string) => {
      const value = values[Number(index)]
      return value === undefined ? marker : String(value)
    })
  }

  return { text, phrase }
}

let clientCopy: ReturnType<typeof createUiCopy> | undefined
const spanish = createUiCopy()

function browserCopy() {
  if (uiLanguage() === 'es') return spanish
  if (clientCopy === undefined) {
    const payload = document.getElementById('hub-english-copy')?.textContent
    if (payload) clientCopy = createUiCopy(JSON.parse(payload) as UiCatalog)
  }
  return clientCopy ?? spanish
}

export function uiText(source: string): string {
  return browserCopy().text(source)
}

export function uiPhrase(source: string, values: readonly unknown[]): string {
  return browserCopy().phrase(source, values)
}

// Legacy notices are stored as rendered Spanish messages. Match only the templates
// emitted by the notification service and preserve the school and account names.
const notificationTemplates = [
  "Coordinación confirmó a un Star para {0}. Revisa su perfil y reserva un momento para su testimonio.",
  "El Star de {0} canceló. Coordinación debe asignar un reemplazo.",
  "El equipo asignó {0} a otro Star. Gracias por ofrecer tu tiempo. Tu solicitud queda disponible para revisión si el lugar se libera.",
  "El equipo te eligió para {0}. Revisa las indicaciones y añade la reunión a tu calendario.",
  "La persona confirmada para {0} canceló. Revisa las solicitudes y elige manualmente un reemplazo.",
  "Recibimos tu solicitud para {0}. El equipo la revisará y confirmará a un único Star.",
  "Retiraste tu participación en {0}.",
  "Se liberó el lugar de {0}. Coordinación puede volver a revisar tu solicitud; todavía no estás confirmado.",
  "Un Star solicitó participar en {0}. Revisa su perfil y disponibilidad.",
  "Ya puedes abrir la reunión de {0} en tu agenda.",
  "{0} compartió la JDP de {1}. Revísala en Reuniones.",
  "{0} respondió tu pregunta sobre {1}. Puedes leerla en Mensajes.",
  "{0}: consulta el estado y los próximos pasos en el Hub.",
  "{0}: coordinación actualizó el estado.",
  "{0}: coordinación asignó esta reunión a otro anfitrión.",
  "{0}: el anfitrión tiene una pregunta por responder.",
  "{0}: el equipo actualizó {1}. Revisa los detalles en el Hub.",
  "{0}: hay una pregunta pendiente en Mensajes.",
  "{0}: revisa la agenda y prepara las indicaciones para el Star.",
  "{0}: revisa la fecha, el idioma y las indicaciones actualizadas en el Hub.",
  "{0}: {1} registró lo ocurrido.{2}",
] as const

function compileTemplate(source: string) {
  const positions: number[] = []
  const pattern = source.split(/(\{\d+\})/).map(part => {
    const marker = /^\{(\d+)\}$/.exec(part)
    if (!marker) return part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    positions.push(Number(marker[1]))
    return '([\\s\\S]*?)'
  }).join('')
  return { source, pattern: new RegExp('^'+pattern+'$'), positions }
}

let notificationPatterns: ReturnType<typeof compileTemplate>[] | undefined

/** Use only for application-owned notices, toasts and validation messages. */
export function systemMessage(source: string): string {
  if (uiLanguage() === 'es') return source
  const fixed = uiText(source)
  if (fixed !== source) return fixed
  for (const entry of notificationPatterns ??= notificationTemplates.map(compileTemplate)) {
    const match = entry.pattern.exec(source)
    if (!match) continue
    const values: string[] = []
    match.slice(1).forEach((value, index) => { values[entry.positions[index]] = value })
    if (entry.source.startsWith('{0}: el equipo actualizó')) values[1] = uiText(values[1])
    if (entry.source === '{0}: {1} registró lo ocurrido.{2}') {
      values[1] = uiText(values[1])
      if (values[2]) values[2] = ' ' + uiText(values[2].trim())
    }
    return uiPhrase(entry.source, values)
  }
  return source
}
