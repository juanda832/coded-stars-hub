import { parseVideoSource, type VideoProgram, type VideoPublication } from './audiovisual.ts'

const date = '2026-12-10T00:00:00.000Z'
const links: ReadonlyArray<{
  id: string; url: string; program: VideoProgram; title: string; en: string; es: string;
  attribution?: string; duration?: number; thumbnail: string; featured?: boolean;
}> = [
  { id: 'orlando', url: 'https://www.youtube.com/watch?v=bh0uaHpQn9A', program: 'Orlando',
    title: 'CODED Orlando 2026', duration: 135, thumbnail: 'orlando-atlantis-exterior-v1', featured: true,
    es: 'Vuelve a la edición de Orlando con el video original del equipo de CODED.',
    en: 'Revisit the Orlando edition in the original video from the CODED team.' },
  { id: 'europe', url: 'https://www.youtube.com/watch?v=u2YrDbswN-E', program: 'London',
    title: 'CODED STEAM in UK!', duration: 130, thumbnail: 'europe-oxford-v1', featured: true,
    es: 'Una mirada de CODED a la STEAM League en el Reino Unido.',
    en: 'CODED takes a look at its UK STEAM League.' },
  { id: 'tokyo', url: 'https://www.youtube.com/watch?v=xXVRsuYtzIY', program: 'Tokyo',
    title: 'Coded Tokyo STEAM Championship', duration: 153, thumbnail: 'tokyo-shibuya-night-v1', featured: true,
    es: 'El campeonato de Tokio desde el canal oficial de CODED.',
    en: 'The Tokyo championship from the official CODED channel.' },
  { id: 'kennedy', url: 'https://www.youtube.com/watch?v=mog9IyT0CPU', program: 'Orlando',
    title: 'NASA’s Artemis I Launch Set to Make History', thumbnail: 'saturn-v', attribution: 'NASA',
    es: 'El Centro Espacial Kennedy como punto de partida para Artemis I. Una referencia para recordar lo que aprendiste de exploración espacial.',
    en: 'Kennedy Space Center as the starting point for Artemis I. A reference to revisit what you learned about space exploration.' },
]

export const editorialVideos: VideoPublication[] = links.map((item, index) => ({
  id: 'editorial-video-' + item.id, title: item.title, body: item.es, audience: 'all', status: 'published',
  authorId: '', authorName: 'CODED Stars Hub', updatedByName: 'CODED Stars Hub',
  createdAt: date, updatedAt: date, version: 1,
  video: { source: parseVideoSource(item.url)!, attribution: item.attribution ?? 'CODED | Coding Education',
    permission: 'Enlace público al canal original. Sin copia, miniatura del proveedor ni inserción del video.',
    permissionConfirmed: true, category: item.attribution ? 'destination' : 'experience', program: item.program,
    language: item.attribution ? 'en' : 'unknown', captions: 'unknown', thumbnail: item.thumbnail,
    origin: item.attribution ? 'external' : 'coded', embed: false, featured: item.featured ?? false,
    order: (index + 1) * 10, englishDescription: item.en, duration: item.duration },
}))
