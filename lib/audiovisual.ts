import type { Publication } from './types.ts'
import { WorkflowError } from './workflow-error.ts'

export const videoCategories = ['experience', 'destination', 'story', 'preparation', 'tutorial'] as const
export const videoPrograms = ['Orlando', 'London', 'Tokyo'] as const
export const videoLanguages = ['es', 'en', 'pt', 'ja', 'other', 'silent', 'unknown'] as const
export type VideoCategory = typeof videoCategories[number]
export type VideoProgram = typeof videoPrograms[number]
export type VideoLanguage = typeof videoLanguages[number]
export type Provider = 'youtube' | 'vimeo'
export type VideoSource = { provider: Provider; id: string; url: string }
export type PublicationVideo = {
  source: VideoSource
  attribution: string
  permission?: string
  permissionConfirmed?: boolean
  category: VideoCategory
  program: VideoProgram | ''
  language: VideoLanguage
  captions: 'unknown' | 'none' | 'es' | 'en' | 'both'
  thumbnail: string
  origin: 'coded' | 'external'
  embed: boolean
  duration?: number
  featured: boolean
  order: number
  englishTitle?: string
  englishDescription?: string
}
export type VideoPublication = Publication & { video: PublicationVideo }

export function parseVideoSource(value: unknown): VideoSource | undefined {
  if (typeof value !== 'string' || value.length > 500) return
  let url: URL
  try { url = new URL(value.trim()) } catch { return }
  if (url.protocol !== 'https:' || url.username || url.password || url.port || url.hash) return
  const hostname = url.hostname
  if (['youtube.com', 'www.youtube.com', 'm.youtube.com', 'youtu.be'].includes(hostname)) {
    const pathId = hostname === 'youtu.be' ? /^\/([\w-]+)\/?$/.exec(url.pathname)?.[1]
      : /^\/(?:shorts|embed)\/([\w-]+)\/?$/.exec(url.pathname)?.[1]
    const id = url.pathname === '/watch' && hostname !== 'youtu.be' ? url.searchParams.get('v') : pathId
    if (id && /^[A-Za-z0-9_-]{11}$/.test(id)) return { provider: 'youtube', id, url: 'https://www.youtube.com/watch?v=' + id }
  }
  if (['vimeo.com', 'www.vimeo.com', 'player.vimeo.com'].includes(hostname) && !url.searchParams.has('h')) {
    const path = hostname === 'player.vimeo.com' ? /^\/video\/(\d{1,12})\/?$/ : /^\/(\d{1,12})\/?$/
    const id = path.exec(url.pathname)?.[1]
    if (id) return { provider: 'vimeo', id, url: 'https://vimeo.com/' + id }
  }
}

export function videoEmbedUrl(source: VideoSource, embed: boolean) {
  if (embed && source.provider === 'vimeo' && /^\d{1,12}$/.test(source.id)) {
    return 'https://player.vimeo.com/video/' + source.id + '?dnt=1&playsinline=1'
  }
}

export function isVideoPublication(post: Publication): post is VideoPublication { return Boolean(post.video) }

function readText(value: unknown) { return typeof value === 'string' ? value.trim() : '' }
function includes<T extends string>(choices: readonly T[], value: unknown): value is T {
  return choices.some(choice => choice === value)
}
export function normalizePublicationVideo(input: Record<string, unknown>, published: boolean, validThumbnail: (id: string) => boolean): PublicationVideo {
  const { category, program, language, captions, origin, thumbnail, featured, embed, order, permissionConfirmed } = input
  const source = parseVideoSource(input.url)
  if (!source) throw new WorkflowError('Usa un enlace público y válido de YouTube o Vimeo.')
  if (!includes(videoCategories, category) || (program !== '' && !includes(videoPrograms, program)) ||
      !includes(videoLanguages, language) || !includes(['unknown', 'none', 'es', 'en', 'both'] as const, captions) ||
      !includes(['coded', 'external'] as const, origin)) {
    throw new WorkflowError('Revisa la categoría, el programa, el idioma y el tipo de fuente.')
  }
  if (typeof thumbnail !== 'string' || (thumbnail && !validThumbnail(thumbnail))) {
    throw new WorkflowError('Elige una miniatura de las fotos acreditadas del Hub.')
  }
  const attribution = readText(input.attribution), permission = readText(input.permission)
  if (attribution.length < 2 || attribution.length > 120 || permission.length > 500) {
    throw new WorkflowError('Indica la fuente y respeta los límites de atribución y permisos.')
  }
  if (typeof order !== 'number' || !Number.isInteger(order) || order < 1 || order > 999) {
    throw new WorkflowError('El orden debe ser un número entre 1 y 999.')
  }
  const duration = input.duration
  if (duration !== undefined && (typeof duration !== 'number' || !Number.isInteger(duration) || duration < 1 || duration > 7200)) {
    throw new WorkflowError('La duración debe estar entre 1 y 7200 segundos.')
  }
  const englishTitle = readText(input.englishTitle), englishDescription = readText(input.englishDescription)
  if (englishTitle.length > 100 || englishDescription.length > 1500) {
    throw new WorkflowError('Revisa la longitud de la traducción.')
  }
  if (embed === true && source.provider !== 'vimeo') throw new WorkflowError('Los videos de YouTube se abren en su fuente.')
  if (published && (permissionConfirmed !== true || permission.length < 8)) {
    throw new WorkflowError('Registra y confirma el permiso antes de publicar.')
  }
  return { source, attribution, permission, permissionConfirmed: permissionConfirmed === true, category, program, language, captions, thumbnail,
    origin, embed: embed === true, duration, order, featured: featured === true, englishTitle, englishDescription }
}

export function orderVideos(a: VideoPublication, b: VideoPublication) {
  return Number(b.video.featured) - Number(a.video.featured) || a.video.order - b.video.order ||
    b.updatedAt.localeCompare(a.updatedAt) || a.id.localeCompare(b.id)
}

export function videoForAudience(post: VideoPublication, isAdmin: boolean): VideoPublication {
  if (isAdmin) return post
  const { permission, permissionConfirmed, ...video } = post.video
  return { ...post, authorId: '', authorName: '', updatedByName: '', video }
}
