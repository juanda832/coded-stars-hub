import Image from 'next/image'
import {cookies} from 'next/headers'
import {allProgramPhotos} from '@/lib/program-photos'
import {createUiCopy, readUiLanguage, UI_LANGUAGE_COOKIE} from '@/lib/ui-language'
import english from '@/lib/ui-en.json'

export default async function PhotoCredits() {
  const language = readUiLanguage((await cookies()).get(UI_LANGUAGE_COOKIE)?.value)
  const {text} = createUiCopy(language === 'en' ? english : undefined)

  return <main className="photo-credits-page">
    <a href="/">{text('Volver al Hub')}</a>
    <h1>{text('Créditos de imágenes')}</h1>
    <p>{text('Fotos de referencia. Las visitas y actividades dependen de la edición.')}</p>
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
