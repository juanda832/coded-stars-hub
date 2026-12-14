'use client'
import { uiLanguage, uiText } from '@/lib/ui-language'

import { useEffect, useId, useState } from 'react'
import { Copy, Pause, Play, RotateCcw } from 'lucide-react'
import type { Meeting, User } from '@/lib/types'
import { languageText } from '@/lib/meeting-utils'
import { experienceFor, programExperiences, type ExperienceProgram } from '@/lib/program-experiences'
import { previousTestimony } from '@/lib/testimony-draft'
import { testimonyGuide } from '@/lib/testimony-guide'

type Props = {
  user: User
  meeting?: Pick<Meeting, 'id' | 'program' | 'language'>
  initialProgram?: string
}

export default function StoryStudio({ user, meeting, initialProgram = 'Orlando' }: Props) {
  const id = useId()
  const [program, setProgram] = useState<ExperienceProgram>(() => experienceFor(initialProgram).id)
  const [draft, setDraft] = useState('')
  const [ready, setReady] = useState(false)
  const [saveStatus, setSaveStatus] = useState('')
  const [copyStatus, setCopyStatus] = useState('')
  const [running, setRunning] = useState(false)
  const [elapsed, setElapsed] = useState(0)
  const room = user.reviewer ? ['review', user.reviewer.id, user.id] : ['account', user.id]
  const storageKey = 'coded-testimony-v2:' + JSON.stringify([...room, meeting?.id ?? '', program])
  const legacyKey = user.reviewer ? null : 'coded-story-v1-' + user.id
  const language = meeting?.language
  const guideLanguage = language === 'English' ? 'en' : language === 'Português' ? 'pt' : language === 'Español' ? 'es' : uiLanguage()
  const guide = testimonyGuide[guideLanguage]

  useEffect(() => {
    try {
      const saved = localStorage.getItem(storageKey)
      setDraft(saved ?? (legacyKey ? previousTestimony(localStorage.getItem(legacyKey), program) : ''))
      setSaveStatus('Se guarda en este dispositivo.')
    } catch {
      setDraft('')
      setSaveStatus('Puedes escribir y copiar tu texto durante esta visita.')
    }
    setReady(true)
  }, [storageKey, program, legacyKey])

  useEffect(() => {
    if (!running) return
    const started = performance.now()
    let counted = 0
    const timer = window.setInterval(() => {
      const seconds = Math.floor((performance.now() - started) / 1000)
      if (seconds === counted) return
      const delta = seconds - counted
      counted = seconds
      setElapsed(value => value + delta)
    }, 250)
    return () => window.clearInterval(timer)
  }, [running])

  function update(value: string) {
    setDraft(value)
    setCopyStatus('')
    try {
      localStorage.setItem(storageKey, value)
      setSaveStatus('Borrador guardado en este dispositivo.')
    } catch {
      setSaveStatus('Copia tu borrador antes de salir para conservarlo.')
    }
  }

  function chooseProgram(value: ExperienceProgram) {
    if (value === program) return
    setReady(false)
    setProgram(value)
    setCopyStatus('')
    setRunning(false)
    setElapsed(0)
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(draft.trim())
      setCopyStatus('Testimonio copiado.')
    } catch {
      setCopyStatus('Selecciona el texto para copiarlo.')
    }
  }

  return <section className="testimony-editor" aria-labelledby={id + '-title'}>
    <div className="testimony-heading">
      <h2 id={id + '-title'}>{uiText("Mi testimonio")}</h2>
      {language && <span>{uiText("Idioma de la JDP ·") + " "}{languageText(language)}</span>}
    </div>
    {!meeting?.program && <div className="experience-programs" aria-label={uiText("Programa de mi historia")}>
      {programExperiences.map(item => <button type="button" key={item.id} disabled={!ready}
        aria-pressed={program === item.id} onClick={() => chooseProgram(item.id)}>{item.label}</button>)}
    </div>}
    <label className="sr-only" htmlFor={id + '-draft'}>{uiText("Mi testimonio")}</label>
    <textarea id={id + '-draft'} value={draft} disabled={!ready} rows={7} maxLength={4000}
      placeholder={uiText("Escribe con tus propias palabras…")} onChange={event => update(event.target.value)}/>
    <p className="testimony-status" role="status">{uiText(saveStatus)}</p>
    <details className="testimony-ideas">
      <summary>{uiText("Ideas para organizar tu testimonio")}</summary>
      <ol lang={guideLanguage}>{guide.map(item => <li key={item}>{item}</li>)}</ol>
    </details>
    <div className="testimony-actions">
      <button type="button" className="primary" disabled={!draft.trim()} onClick={() => setRunning(value => !value)}>
        {running ? <Pause size={17}/> : <Play size={17}/>} {running ? uiText("Pausar") : elapsed ? uiText("Continuar ensayo") : uiText("Ensayar")}
      </button>
      <output aria-label={uiText("Tiempo de ensayo")}>{String(Math.floor(elapsed / 60)).padStart(2,'0')}:{String(elapsed % 60).padStart(2,'0')}</output>
      <button type="button" className="secondary-button" aria-label={uiText("Reiniciar tiempo de ensayo")} disabled={!elapsed && !running}
        onClick={() => { setRunning(false); setElapsed(0) }}><RotateCcw size={17}/></button>
      <button type="button" className="secondary-button" onClick={() => void copy()} disabled={!draft.trim()}>
        <Copy size={17}/>{" " + uiText("Copiar texto")}</button>
    </div>
    {copyStatus && <p className="testimony-status" role="status">{uiText(copyStatus)}</p>}
  </section>
}
