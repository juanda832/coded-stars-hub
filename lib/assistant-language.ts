import type { UiLanguage } from './ui-language.ts'

const englishPhrases: ReadonlyArray<readonly [RegExp, string]> = [
  [/\b(?:show me|find|browse|look for|what meetings|which meetings)\b/g, 'buscar reunion'],
  [/\b(?:this week|next seven days|next 7 days)\b/g, 'esta semana'],
  [/\bin (english|spanish|portuguese)\b/g, 'en $1'],
  [/\b(?:my applications|my application|my registration|application status)\b/g, 'mi solicitud'],
  [/\b(?:withdraw|cancel)\b/g, 'retirar'],
  [/\b(?:open meetings|only open|available meetings)\b/g, 'solo abiertas'],
  [/\b(?:all dates|any date|any time)\b/g, 'todas las fechas'],
  [/\b(?:all languages|any language)\b/g, 'todos los idiomas'],
  [/\b(?:all programs|any program)\b/g, 'todos los programas'],
  [/\b(?:without filters|clear filters)\b/g, 'sin filtros'],
  [/\b(?:could not speak|couldn t speak|did not get to speak|never got to speak|didn t get a turn)\b/g, 'no tuve la palabra'],
  [/\b(?:no families|no parents)\b/g, 'no hubo familias'],
  [/\b(?:did not happen|didn t take place)\b/g, 'no ocurrio'],
  [/\b(?:how can i prepare|how do i prepare)\b/g, 'como preparar'],
  [/\b(?:how can i report|how do i report|how do i record)\b/g, 'como registrar'],
  [/\b(?:write an invitation|draft an invitation|create a post)\b/g, 'redacta invitacion'],
  [/\b(?:who decides|who confirms|manual selection)\b/g, 'quien confirma'],
  [/\b(?:review candidates|review applicants)\b/g, 'revisar candidatos'],
  [/\b(?:pending questions|unanswered questions)\b/g, 'preguntas pendientes'],
  [/\b(?:ask the host|ask my host|question for the host)\b/g, 'preguntar al anfitrion'],
  [/\b(?:one minute|make it shorter|shorter|more concise)\b/g, 'mas breve'],
  [/\b(?:more detail|make it longer|longer|expand)\b/g, 'mas detallado'],
  [/\b(?:template|use an outline)\b/g, 'prefiero usar una plantilla'],
  [/\b(?:personalize|personalise|my own words)\b/g, 'personalizar'],
  [/\b(?:finish with my memory|keep my memory)\b/g, 'prefiero terminar'],
  [/\b(?:i don t know|i can t remember|not sure)\b/g, 'no se'],
  [/\b(?:start over|new topic)\b/g, 'nuevo tema'],
  [/\b(?:what should i do|what needs my attention|next step)\b/g, 'siguiente paso'],
  [/\b(?:the first one|the first|first one)\b/g, 'la primera'],
  [/\b(?:the second one|the second|second one)\b/g, 'la segunda'],
  [/\b(?:the third one|the third|third one)\b/g, 'la tercera'],
  [/\b(?:the last one|the last|last one)\b/g, 'la ultima'],
]

const englishWords: Record<string, string> = {
  hello:'hola', hi:'hola', thanks:'gracias', today:'hoy', tomorrow:'manana', week:'semana', upcoming:'proximas',
  agenda:'agenda', schedule:'horario', meetings:'reuniones', meeting:'reunion', calendar:'calendario',
  application:'solicitud', applications:'solicitudes', confirmed:'confirmada', confirm:'confirma', pending:'pendientes',
  prepare:'preparar', preparing:'preparar', testimony:'testimonio', story:'historia', rehearsal:'ensayo', practice:'ensayo',
  nervous:'nervios', shy:'verguenza', afraid:'miedo', anxiety:'nervios', host:'anfitrion', questions:'preguntas',
  question:'pregunta', ask:'pregunta', link:'enlace', speak:'hablar', language:'idioma', result:'resultado',
  results:'resultados', report:'registrar', feedback:'feedback', invite:'invitacion', announcement:'publicacion',
  publish:'publicacion', post:'publicacion', profile:'perfil', account:'cuenta', availability:'disponibilidad',
  login:'acceso', permissions:'permisos', privacy:'privacidad', passwords:'contrasena', password:'contrasena',
}

export function assistantIntentText(normalized: string, language: UiLanguage) {
  if (language !== 'en') return normalized
  const phrases = englishPhrases.reduce((text, [pattern, replacement]) => text.replace(pattern, replacement), normalized)
  return phrases.replace(/\b[a-z]+\b/g, word => englishWords[word] ?? word)
}
