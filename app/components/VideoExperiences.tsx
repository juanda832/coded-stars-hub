'use client'

import { useEffect, useId, useRef, useState } from 'react'
import Image from 'next/image'
import { Clapperboard, ExternalLink, Play } from 'lucide-react'
import { videoEmbedUrl, type PublicationVideo, type VideoPublication } from '@/lib/audiovisual'
import { videoThumbnail } from '@/lib/program-photos'
import { uiLanguage, uiText } from '@/lib/ui-language'
import Dialog from './Dialog'
import {film,topics} from '@/lib/film-guide'

const categories = { experience: 'Experiencias CODED', destination: 'Destinos y programas', story: 'Testimonios de Stars', preparation: 'Preparación para JDP', tutorial: 'Tutoriales del Hub' } as const
const languages = { es: 'Español', en: 'Inglés', pt: 'Portugués', ja: 'Japonés', other: 'Otro idioma', silent: 'Sin audio hablado', unknown: 'Idioma sin verificar' } as const
const captions = { es: 'Subtítulos en español', en: 'Subtítulos en inglés', both: 'Subtítulos en español e inglés', none: 'Sin subtítulos', unknown: 'Subtítulos sin verificar' } as const

export const categoryLabel = (category: PublicationVideo['category']) => uiText(categories[category])
export const languageLabel = (language: PublicationVideo['language']) => uiText(languages[language])
export const captionsLabel = (value: PublicationVideo['captions']) => uiText(captions[value])

export function titleFor(post: VideoPublication) {
  return uiLanguage() === 'en' && post.video.englishTitle ? post.video.englishTitle : post.title
}

export function videoTime(seconds: number) {
  return Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0')
}

function VimeoPlayer({ url, title }: { url: string; title: string }) {
  const frame = useRef<HTMLIFrameElement>(null)
  const [state, setState] = useState<'loading' | 'ready' | 'stalled' | 'error'>('loading')
  useEffect(() => {
    const origin = 'https://player.vimeo.com'
    let sawResponse = false
    let registered = false
    let playbackTimer: number | undefined
    let seconds = 0
    let startedAt = 0
    const clearPlaybackTimer = () => { window.clearTimeout(playbackTimer); playbackTimer = undefined }
    function receive(event: MessageEvent) {
      if (event.origin !== origin || event.source !== frame.current?.contentWindow) return
      let response: { event?: string; method?: string; data?: {seconds?: number} } | undefined
      try { response = typeof event.data === 'string' ? JSON.parse(event.data) : event.data } catch { return }
      if (response?.event === 'error') {
        sawResponse = true
        clearPlaybackTimer()
        setState('error')
      } else if (response?.event === 'ready' || response?.method === 'ping') {
        sawResponse = true
        if (!registered) {
          registered = true
          for (const value of ['error','play','pause','ended','timeupdate']) {
            frame.current?.contentWindow?.postMessage({ method: 'addEventListener', value }, origin)
          }
        }
        setState(previous => previous === 'loading' ? 'ready' : previous)
      } else if (response?.event === 'play') {
        startedAt = seconds
        clearPlaybackTimer()
        playbackTimer = window.setTimeout(() => setState('stalled'), 10000)
      } else if (response?.event === 'pause' || response?.event === 'ended') {
        clearPlaybackTimer()
      } else if (response?.event === 'timeupdate' && typeof response.data?.seconds === 'number') {
        seconds = response.data.seconds
        if (seconds > startedAt + 0.3) {
          clearPlaybackTimer()
          setState(previous => previous === 'stalled' ? 'ready' : previous)
        }
      }
    }
    window.addEventListener('message', receive)
    const timer = window.setTimeout(() => { if (!sawResponse) setState('error') }, 9000)
    return () => { window.removeEventListener('message', receive); window.clearTimeout(timer); clearPlaybackTimer() }
  }, [])
  return <><div className="video-player">
    <iframe ref={frame} src={url} title={title} allow="fullscreen; picture-in-picture" allowFullScreen
      sandbox="allow-scripts allow-same-origin allow-presentation" referrerPolicy="strict-origin-when-cross-origin"
      onLoad={() => frame.current?.contentWindow?.postMessage({ method: 'ping' }, 'https://player.vimeo.com')}
      onError={() => setState('error')}/>
  </div>{state !== 'ready' && <p role="status">{uiText(state === 'error'
    ? 'Si el video está restringido o no carga, ábrelo en la fuente original.'
    : state === 'stalled' ? 'El video sigue sin empezar. Puedes abrirlo en Vimeo.' : 'Cargando reproductor…')}</p>}</>
}

export function VideoDialog({ post, onClose }: { post: VideoPublication; onClose: () => void }) {
  const [loaded, setLoaded] = useState(false)
  const { video } = post, title = titleFor(post)
  const en = uiLanguage()==='en'
  const guide = film(post)
  const description = uiLanguage() === 'en' ? video.englishDescription || post.body : post.body
  const embed = videoEmbedUrl(video.source, video.embed)
  return <Dialog title={title} onClose={onClose} className="experience-video-dialog">
    <p>{description}</p>
    {guide && <div className="film-still">
      <Image src={'/photos/visual/'+guide.scene+'.webp'} alt="" fill sizes="(max-width:700px) 90vw, 650px"/>
      <a href={'/photo-credits#'+guide.scene} target="_blank" rel="noopener noreferrer">{en?'Reference photo':'Foto de referencia'}</a>
    </div>}
    <p className="video-source">{video.attribution} · {uiText(video.origin === 'coded' ? 'Canal oficial de CODED' : 'Referencia externa')}</p>
    <p className="video-source">{video.language!=='unknown'&&languageLabel(video.language)+' · '}{captionsLabel(video.captions)}{guide?.auto&&(en?' (automatic)':' (automáticos)')}</p>
    {embed && (loaded ? <VimeoPlayer url={embed} title={title}/> : <div className="video-consent">
      <p>{uiText('Al cargar el reproductor, te conectarás con Vimeo.')}</p>
      <button className="primary" onClick={() => setLoaded(true)}><Play size={17} aria-hidden="true"/> {uiText('Cargar reproductor')}</button>
    </div>)}
    <a className={embed ? 'secondary-button video-source-link' : 'primary video-source-link'} href={video.source.url} target="_blank" rel="noopener noreferrer">
      {uiText('Abrir en la fuente original')} <ExternalLink size={16} aria-hidden="true"/>
    </a>
  </Dialog>
}

export default function VideoExperiences({ videos, heading = 'Videos de este programa' }: { videos: VideoPublication[]; heading?: string }) {
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const selected = videos.find(post => post.id === selectedId)
  const titleId = useId()
  useEffect(() => { if (selectedId && !selected) setSelectedId(null) }, [selectedId, selected])
  if (!videos.length) return null
  return <section className="destination-videos" aria-labelledby={titleId}>
    <h3 id={titleId}>{uiText(heading)}</h3>
    <div className="destination-video-grid">
      {videos.map(post => {
        const guide=film(post)
        const photo = guide ? {src:'/photos/visual/'+guide.scene+'.webp',focus:'50% 50%'} : videoThumbnail(post.video.thumbnail)
        return <button type="button" className="destination-video-card" key={post.id} onClick={() => setSelectedId(post.id)}>
          <span className="destination-video-image">
            {photo && <Image src={photo.src} alt="" fill loading="lazy" sizes="(max-width: 700px) 90vw, (max-width: 1100px) 40vw, 360px" style={{ objectPosition: photo.focus }} />}
            <span className="video-play-icon">{post.video.embed ? <Play size={19} aria-hidden="true"/> : <ExternalLink size={18} aria-hidden="true"/>}</span>
            {post.video.duration && <span className="video-duration">{videoTime(post.video.duration)}</span>}
          </span>
          <span className="destination-video-copy">
            <span className="video-card-kicker"><Clapperboard size={15} aria-hidden="true"/> {guide?topics[guide.topic][uiLanguage()==='en'?1:0]:categoryLabel(post.video.category)}</span>
            <strong>{titleFor(post)}</strong>
            <span>{post.video.attribution} {post.video.captions!=='unknown' && post.video.captions!=='none'&&<small className="film-cc">CC {post.video.captions.toUpperCase()}{guide?.auto?' · Auto':''}</small>}</span>
          </span>
        </button>
      })}
    </div>
    {selected && <VideoDialog key={selected.video.source.url + String(selected.video.embed)} post={selected} onClose={() => setSelectedId(null)}/>}
  </section>
}
