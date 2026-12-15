// Only the cover index is needed before opening an album. Keep the photo
// metadata and author credits in the deferred viewer and the credits page.
import type { ExperienceProgram } from './program-experiences'
import { photosFor } from './program-photos'

const covers = {
  Orlando: { id: 'kennedy', width: 1920, height: 1280, es: 'Centro Espacial Kennedy', en: 'Kennedy Space Center', focus: '46% 22%' },
  Tokyo: { id: 'tokyo-tower', width: 1920, height: 1080, es: 'Torre de Tokio', en: 'Tokyo Tower', focus: '50% 50%' },
  London: { id: 'tower-bridge', width: 1920, height: 1280, es: 'Tower Bridge', en: 'Tower Bridge', focus: '50% 50%' },
}

export function destinationCover(program: ExperienceProgram, english: boolean) {
  const cover = covers[program]
  return { ...cover, src: '/photos/visual/' + cover.id + '.webp', place: english ? cover.en : cover.es }
}

const additions:Record<string,number> = {Orlando:16,Tokyo:14,London:13}
export function albumSize(program:string) {
  return photosFor(program).length + (Object.hasOwn(additions,program) ? additions[program] : 0)
}
