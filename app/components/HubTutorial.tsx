'use client'

import { useEffect, useRef, useState } from 'react'
import { Play } from 'lucide-react'
import { uiLanguage, uiText } from '@/lib/ui-language'
import { videoTime } from './VideoExperiences'
import Dialog from './Dialog'

const tutorials = {
  star: {
    title: 'Solicitar y preparar tu JDP', seconds: 37,
    transcript: [
      'En Reuniones, abre una oportunidad y revisa la hora en tu zona.',
      'Solicita participar. La coordinación revisará tu solicitud y confirmará a un Star.',
      'En Mis solicitudes puedes ver el estado. En Preparación, ensaya un recuerdo y lo que aprendiste con tus propias palabras.',
      'En las participaciones confirmadas puedes consultar las indicaciones y añadir la reunión a tu calendario.',
    ],
  },
  host: {
    title: 'Enviar una JDP a coordinación', seconds: 34,
    transcript: [
      'Desde Inicio, abre Enviar una JDP.',
      'Escribe el colegio, la fecha, la hora de Orlando y el enlace. Indica el programa si lo conoces.',
      'Envía la reunión para revisión. En Reuniones puedes consultar su estado.',
    ],
  },
  coordination: {
    title: 'Revisar candidatos y confirmar a un Star', seconds: 46,
    transcript: [
      'En Solicitudes, abre una reunión y revisa los perfiles de sus candidatos.',
      'Elige manualmente a un Star. Solo puede quedar una persona confirmada.',
      'En Seguimiento puedes consultar resultados y dar seguimiento a las incidencias.',
    ],
  },
  overview: {
    title: 'Así funciona una JDP en el Hub', seconds: 62,
    transcript: [
      'El anfitrión entrega los datos de su Jornada de Padres.',
      'Coordinación publica la reunión. Los Stars pueden solicitar participar y consultar el estado.',
      'Coordinación revisa las solicitudes y elige a una persona.',
      'Tras la JDP, los perfiles registran qué pasó. Coordinación puede revisar los resultados.',
    ],
  },
} as const

function applyCaption(video: HTMLVideoElement | null, language: string) {
  if (!video) return
  for (const track of Array.from(video.textTracks)) track.mode = track.language === language ? 'showing' : 'disabled'
}

export default function HubTutorial({ id }: { id: keyof typeof tutorials }) {
  const [open, setOpen] = useState(false)
  const [failed, setFailed] = useState(false)
  const tutorial = tutorials[id]
  const folder = '/tutorials/'
  const base = folder + id
  const language = uiLanguage()
  const [captions, setCaptions] = useState<string>(language)
  const videoRef = useRef<HTMLVideoElement>(null)
  const playbackStarted = useRef(false)

  useEffect(() => {
    const video = videoRef.current
    if (!open || !video) return
    applyCaption(video, language)
    const tracks = video.textTracks
    function syncCaptions() {
      if (!playbackStarted.current) return
      setCaptions(Array.from(tracks).find(track => track.mode === 'showing')?.language ?? '')
    }
    tracks.addEventListener('change', syncCaptions)
    return () => tracks.removeEventListener('change', syncCaptions)
  }, [open, language])
  return <div className="context-tutorial">
    <button type="button" className="text-link" onClick={() => { setFailed(false); playbackStarted.current = false; setCaptions(language); setOpen(true) }}>
      <Play size={17} aria-hidden="true"/> {uiText(tutorial.title)} <span className="video-source">· {videoTime(tutorial.seconds)}</span>
    </button>
    {open && <Dialog title={uiText(tutorial.title)} onClose={() => setOpen(false)} className="experience-video-dialog tutorial-dialog">
      <div className="video-player">
        <video ref={videoRef} controls playsInline preload="none" aria-label={uiText(tutorial.title)} poster={base + '.webp'} onPlaying={() => {
          if (playbackStarted.current) return
          playbackStarted.current = true
          applyCaption(videoRef.current, captions)
        }} onError={() => setFailed(true)}>
          <source src={base + '.mp4'} type="video/mp4" onError={() => setFailed(true)}/>
          <track kind="captions" label="Español" srcLang="es" src={base + '.es.vtt'}/>
          <track kind="captions" label="English" srcLang="en" src={base + '.en.vtt'}/>
          <a href={base + '.mp4'}>{uiText('Abrir el video')}</a>
        </video>
      </div>
      <label className="tutorial-captions">{uiText('Subtítulos')}
        <select value={captions} onChange={event => {
          setCaptions(event.target.value)
          applyCaption(videoRef.current, event.target.value)
        }}>
          <option value="es" lang="es">Español</option>
          <option value="en" lang="en">English</option>
          <option value="">{uiText('Sin subtítulos')}</option>
        </select>
      </label>
      <p className="video-source">{uiText('Recorrido del Hub con datos ficticios · Subtítulos en español e inglés')}</p>
      {failed && <p role="status">{uiText('El video no se pudo reproducir. Puedes abrirlo directamente o leer los pasos.')}{' '}
        <a href={base + '.mp4'} target="_blank" rel="noopener noreferrer">{uiText('Abrir el video')}</a></p>}
      <details className="tutorial-transcript"><summary>{uiText('Leer los pasos')}</summary><ol>{tutorial.transcript.map(step => <li key={step}>{uiText(step)}</li>)}</ol></details>
    </Dialog>}
  </div>
}
