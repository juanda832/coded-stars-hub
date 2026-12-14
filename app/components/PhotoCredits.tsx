import Image from 'next/image'
import catalog from '@/lib/visual-photos.json'
import {referencePhoto} from '@/lib/visual-gallery'
import {cookies} from 'next/headers'
import {allProgramPhotos} from '@/lib/program-photos'
import {createUiCopy, readUiLanguage, UI_LANGUAGE_COOKIE} from '@/lib/ui-language'
import english from '@/lib/ui-en.json'

export default async function PhotoCredits() {
  const language = readUiLanguage((await cookies()).get(UI_LANGUAGE_COOKIE)?.value)
  const {text} = createUiCopy(language === 'en' ? english : undefined)

  const en = language === 'en'
  return <main className="photo-credits-page">
    <a href="/">{text('Volver al Hub')}</a>
    <h1>{text('Créditos de imágenes')}</h1>
    <p>{text('Fotos de referencia. Las visitas y actividades dependen de la edición.')}</p>
    <p>{en
      ? 'The following photographs come from independent sources. They illustrate places and subjects. They do not document CODED participants or imply sponsorship.'
      : 'Estas fotografías de fuentes externas ilustran destinos y temas de aprendizaje. No identifican a participantes de CODED ni implican patrocinio.'}</p>
    <p>{en
      ? 'Each WebP copy retains its original license. Images were resized, compressed and framed for different screens. The original file and author details are linked below.'
      : 'Cada copia WebP conserva la licencia de su original. Se ajustaron el tamaño, la compresión y el encuadre según la pantalla. Cada ficha enlaza al archivo original y sus datos de autoría.'}</p>
    <ul>{catalog.map(item => {
      const photo = referencePhoto(item,en)
      return <li id={photo.id} key={photo.id}>
        <Image width={photo.width} height={photo.height} src={photo.src}
          sizes="(max-width: 540px) 90vw, 180px" alt={photo.alt} loading="lazy"/>
        <div>
          <h2>{photo.title}</h2>
          <p>{photo.caption}</p>
          <p>{photo.author}</p>
          <a href={photo.source} rel="noopener noreferrer">{item.originalTitle}</a>
          {' · '}
          <a href={photo.licenseUrl} rel="noopener noreferrer">{photo.license}</a>
        </div>
      </li>
    })}</ul>
    <h2>{en?'Original collection':'Colección original'}</h2>
    <ul>{allProgramPhotos.map(photo => <li key={photo.id}>
      <Image width={photo.width} height={photo.height} src={photo.src}
        sizes="(max-width: 540px) 90vw, 180px" alt={text(photo.alt)}/>
      <div>
        <h2>{text(photo.title)}</h2>
        <p>{text(photo.caption)}</p>
        <a href={photo.source} rel="noopener noreferrer">{photo.author}</a>
        {' · '}
        <a href={photo.licenseUrl} rel="noopener noreferrer">{photo.license}</a>
      </div>
    </li>)}</ul>
  </main>
}
