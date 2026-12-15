'use client'

import { useEffect, useState, type FormEvent } from 'react'
import { Clapperboard, Eye, Pencil, Plus } from 'lucide-react'
import { parseVideoSource, videoCategories, videoLanguages, videoPrograms, type VideoPublication } from '@/lib/audiovisual'
import { photoCollections } from '@/lib/program-photos'
import { programName } from '@/lib/program-labels'
import VideoExperiences from './VideoExperiences'
import {film,topics} from '@/lib/film-guide'
import { uiLanguage, uiText } from '@/lib/ui-language'
import type { HubData, Publication } from '@/lib/types'
import type { HubAction } from './StarExperience'
import Dialog from './Dialog'
import { captionsLabel, categoryLabel, languageLabel, titleFor, VideoDialog } from './VideoExperiences'

function statusLabel(status: Publication['status']) {
  return uiText(status === 'draft' ? 'Borrador' : status === 'archived' ? 'Archivado' : 'Publicado')
}

function VideoEditor({ post, busy, error, action, onClose, onSaved }: {
  post?: VideoPublication; busy: boolean; error: string; action: HubAction; onClose: () => void; onSaved: (status: Publication['status']) => void
}) {
  const video = post?.video
  const [url, setUrl] = useState(video?.source.url ?? '')
  const [embed, setEmbed] = useState(video?.embed ?? false)
  const [confirmed, setConfirmed] = useState(video?.permissionConfirmed ?? false)
  const source = parseVideoSource(url)
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    const rawState = (event.nativeEvent as SubmitEvent).submitter?.getAttribute('value')
    const status: Publication['status'] = rawState === 'published' || rawState === 'archived' ? rawState : 'draft'
    const payload = Object.fromEntries(fields)
    if (await action({ ...payload, action: 'publication_video_save', publicationId: post?.id, version: post?.version,
      status, order: Number(fields.get('order')), duration: fields.get('duration') ? Number(fields.get('duration')) : undefined,
      embed: source?.provider === 'vimeo' && embed, permissionConfirmed: confirmed, featured: fields.has('featured') }, 'Video guardado.')) {
      onSaved(status)
      onClose()
    }
  }
  return <Dialog title={uiText(post ? 'Editar video' : 'Agregar video')} onClose={onClose} className="video-editor">
    <form onSubmit={save}><fieldset disabled={busy}>
      <label>{uiText('Enlace público de YouTube o Vimeo')}<input type="url" name="url" required maxLength={500} value={url}
        onChange={event => { setUrl(event.target.value); setEmbed(false); setConfirmed(false) }} placeholder="https://"/></label>
      <label>{uiText('Título')}<input name="title" defaultValue={post?.title} required minLength={4} maxLength={100}/></label>
      <label>{uiText('Descripción')}<textarea name="body" defaultValue={post?.body} required rows={3} minLength={10} maxLength={1500}/></label>
      <div className="video-form-grid">
        <label>{uiText('Categoría')}<select name="category" defaultValue={video?.category ?? 'experience'}>
          {videoCategories.map(category => <option key={category} value={category}>{categoryLabel(category)}</option>)}
        </select></label>
        <label>{uiText('Programa')}<select name="program" defaultValue={video?.program ?? ''}><option value="">{uiText('Todos los programas')}</option>
          {videoPrograms.map(program => <option key={program} value={program}>{programName(program)}</option>)}
        </select></label>
        <label>{uiText('Idioma del video')}<select name="language" defaultValue={video?.language ?? 'unknown'}>
          {videoLanguages.map(language => <option key={language} value={language}>{languageLabel(language)}</option>)}
        </select></label>
        <label>{uiText('Subtítulos')}<select name="captions" defaultValue={video?.captions ?? 'unknown'}>
          {(['unknown', 'none', 'es', 'en', 'both'] as const).map(value => <option key={value} value={value}>{captionsLabel(value)}</option>)}
        </select></label>
        <label>{uiText('Tipo de fuente')}<select name="origin" defaultValue={video?.origin ?? 'external'}>
          <option value="external">{uiText('Referencia externa')}</option><option value="coded">{uiText('Canal oficial de CODED')}</option>
        </select></label>
        <label>{uiText('Quién puede verlo')}<select name="audience" defaultValue={post?.audience ?? 'all'} onChange={() => setConfirmed(false)}>
          <option value="all">{uiText('Todo el Hub')}</option><option value="star">Coded Stars</option><option value="host">{uiText('Anfitriones')}</option>
        </select></label>
        <label>{uiText('Fuente y atribución')}<input name="attribution" defaultValue={video?.attribution} required minLength={2} maxLength={120}/></label>
        <label>{uiText('Miniatura acreditada')}<select name="thumbnail" defaultValue={video?.thumbnail ?? ''}>
          <option value="">{uiText('Sin foto')}</option>
          {videoPrograms.map(program => <optgroup label={programName(program)} key={program}>
            {photoCollections[program].map(photo => <option key={photo.id} value={photo.id}>{uiText(photo.title)}</option>)}
          </optgroup>)}
        </select></label>
        <label>{uiText('Posición (1 primero)')}<input name="order" type="number" min={1} max={999} defaultValue={video?.order ?? 100} required/></label>
        <label>{uiText('Duración en segundos')}<input name="duration" type="number" min={1} max={7200} defaultValue={video?.duration}/></label>
      </div>
      <label>{uiText('Permiso de uso (solo coordinación)')}<textarea name="permission" defaultValue={video?.permission} rows={2}
        maxLength={500} onChange={() => setConfirmed(false)}/></label>
      <p className="video-source">{uiText('Registra el permiso para enlazar o insertar el video y, si aparecen menores, la autorización aplicable. Evita incluir datos personales.')}</p>
      {source?.provider === 'vimeo' && <label className="video-check">
        <input type="checkbox" checked={embed} onChange={event => { setEmbed(event.target.checked); setConfirmed(false) }}/>
        {uiText('Permitir el reproductor de Vimeo si la fuente autoriza la inserción')}
      </label>}
      <label className="video-check"><input type="checkbox" checked={confirmed} onChange={event => setConfirmed(event.target.checked)}/>
        {uiText('Confirmo que el uso está autorizado')}</label>
      <label className="video-check"><input type="checkbox" name="featured" defaultChecked={video?.featured}/>{uiText('Destacar este video')}</label>
      <details className="video-translation"><summary>{uiText('Versión en inglés (opcional)')}</summary>
        <label>{uiText('Título en inglés')}<input name="englishTitle" defaultValue={video?.englishTitle} maxLength={100}/></label>
        <label>{uiText('Descripción en inglés')}<textarea name="englishDescription" defaultValue={video?.englishDescription} rows={2} maxLength={1500}/></label>
      </details>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="publication-editor-actions">
        {post && post.status !== 'archived' && <button className="secondary-button" type="submit" value="archived">{uiText('Archivar')}</button>}
        <button className="secondary-button" type="submit" value="draft">{uiText(post?.status === 'published' ? 'Despublicar' : 'Guardar borrador')}</button>
        <button className="primary" type="submit" value="published" disabled={!confirmed || !source}>{uiText(post?.status === 'published' ? 'Publicar cambios' : 'Publicar')}</button>
      </div>
    </fieldset></form>
  </Dialog>
}

export default function VideoPublications({ videos, role, busy, error, action, onClearError }: {
  videos: VideoPublication[]; role: HubData['user']['role']; busy: boolean; error: string; action: HubAction; onClearError: () => void
}) {
  const [editor, setEditor] = useState<VideoPublication | 'new' | null>(null)
  const [previewId, setPreviewId] = useState<string | null>(null)
  const [state, setState] = useState<Publication['status']>('published')
  const [category, setCategory] = useState('')
  const [topic,setTopic] = useState('')
  const [program,setProgram] = useState('')
  const en=uiLanguage()==='en'
  const admin = role === 'admin'
  const visible = videos.filter(post => post.status === state && (!program || post.video.program===program) && (!topic || film(post)?.topic===topic) && (!category || post.video.category === category))
  const preview = visible.find(post => post.id === previewId)
  useEffect(() => { if (previewId && !preview) setPreviewId(null) }, [previewId, preview])
  return <section className="video-publications" aria-labelledby="video-publications-heading">
    <div className="section-heading video-publications-header"><h1 id="video-publications-heading">{uiText('Videos y experiencias')}</h1>
      {admin && <button className="primary" onClick={() => { onClearError(); setEditor('new') }}><Plus size={18} aria-hidden="true"/> {uiText('Agregar video')}</button>}
    </div>
    <div className="video-list-controls">
      {admin && <label>{uiText('Estado del video')}<select value={state} onChange={event => setState(event.target.value as Publication['status'])}>
        {(['published', 'draft', 'archived'] as const).map(value => <option key={value} value={value}>{statusLabel(value)}</option>)}
      </select></label>}
      <label>{en?'Destination':'Destino'}<select value={program} onChange={e=>setProgram(e.target.value)}>
        <option value="">{en?'All destinations':'Todos los destinos'}</option>
        {videoPrograms.map(key=><option key={key} value={key}>{programName(key)}</option>)}
      </select></label>
      <label>{en?'Topic':'Tema'}<select value={topic} onChange={e=>setTopic(e.target.value)}>
        <option value="">{en?'All topics':'Todos los temas'}</option>
        {Object.entries(topics).filter(([key])=>videos.some(post=>post.status===state&&film(post)?.topic===key)).map(([key,label])=><option key={key} value={key}>{label[en?1:0]}</option>)}
      </select></label>
      <label>{uiText('Categoría')}<select value={category} onChange={event => setCategory(event.target.value)}>
        <option value="">{uiText('Todas las categorías')}</option>
        {videoCategories.map(value => <option key={value} value={value}>{categoryLabel(value)}</option>)}
      </select></label>
    </div>
    {(category||topic||program)&&<button className="text-link" onClick={()=>{setCategory('');setTopic('');setProgram('')}}>{en?'Clear filters':'Quitar filtros'}</button>}
    {visible.length && role==='star' ? <VideoExperiences videos={visible} heading={en?'Explore the collection':'Explora la colección'}/> : visible.length ? <ul className="video-management-list">{visible.map(post => <li key={post.id}>
      <Clapperboard size={21} aria-hidden="true"/>
      <div><strong>{titleFor(post)}</strong><small>{[categoryLabel(post.video.category), post.video.program && programName(post.video.program), post.video.attribution].filter(Boolean).join(' · ')}</small>
        {admin && <small>{uiText('Posición')} {post.video.order}{post.video.featured && (' · ' + uiText('Destacado'))}</small>}
      </div>
      <div className="video-row-actions">
        <button className="secondary-button" onClick={() => setPreviewId(post.id)}><Eye size={15} aria-hidden="true"/> {uiText('Ver video')}</button>
        {admin && <button className="secondary-button" onClick={() => { onClearError(); setEditor(post) }}><Pencil size={15} aria-hidden="true"/> {uiText('Editar')}</button>}
      </div>
    </li>)}</ul> : <p className="video-source">{uiText('No hay videos en esta vista.')}</p>}
    {preview && <VideoDialog key={preview.video.source.url + String(preview.video.embed)} post={preview} onClose={() => setPreviewId(null)}/>}
    {editor && <VideoEditor post={editor === 'new' ? undefined : editor} busy={busy} error={error} action={action} onSaved={status => { setState(status); setCategory(''); setTopic(''); setProgram('') }} onClose={() => { setEditor(null); onClearError() }}/>}
  </section>
}
