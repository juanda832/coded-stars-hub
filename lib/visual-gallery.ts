import catalog from './visual-photos.json'
import { photosFor, type ProgramPhoto } from './program-photos'

export function referencePhoto(item: (typeof catalog)[number], english: boolean): ProgramPhoto {
  const {id,src,width,height,focus,author,source,license,licenseUrl} = item
  const {title,caption} = english ? item.en : item.es
  return {
    id, src, width, height, focus, author, source, licenseUrl,
    license: license === 'Public domain' ? (english ? 'US public domain' : 'Dominio público en EE. UU.') : license,
    title, place:title, caption, alt:caption, category:'reference',
  }
}

export function albumFor(program: string, english: boolean): readonly ProgramPhoto[] {
  // Keep meeting art, video thumbnails and other keyed photo choices stable.
  const additions = catalog.filter(item => item.program === program && program !== 'Hub')
  return [...additions.map(item => referencePhoto(item, english)), ...photosFor(program)]
}
