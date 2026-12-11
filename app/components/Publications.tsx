'use client'
import { uiPhrase, uiText } from '@/lib/ui-language'
import { useEffect, useState } from 'react'
import dynamic from 'next/dynamic'
import { ArrowRight, Eye, FileText, Megaphone, Pencil, Plus, Send } from 'lucide-react'
import type { HubData, Publication } from '@/lib/types'
import type { HubAction } from './StarExperience'
import Dialog from './Dialog'
import type { AssistantDraft } from '@/lib/assistant-types'

const VideoPublications = dynamic(() => import('./VideoPublications'))
const audienceLabels={get all() { return uiText("Todo el Hub") },star:'Coded Stars',get host() { return uiText("Anfitriones") }}
const statusLabels={get draft() { return uiText("Borrador") },get published() { return uiText("Publicada") },get archived() { return uiText("Archivada") }}
function PublicationEditor({post,busy,error,action,onClose,onSaved,initialDraft}:{initialDraft?:AssistantDraft;onSaved:(status:Publication['status'])=>void;post?:Publication;busy:boolean;error:string;action:HubAction;onClose:()=>void}) {
 const [title,setTitle]=useState(post?.title||initialDraft?.title||''),[body,setBody]=useState(post?.body||initialDraft?.text||''),[audience,setAudience]=useState<Publication['audience']>(post?.audience||'all')
 const valid=title.trim().length>=4&&body.trim().length>=10
 async function save(status:Publication['status']){if(await action({action:'publication_save',publicationId:post?.id,version:post?.version,title,body,audience,status},status==='published'?'Publicación guardada. El público elegido recibió un aviso.':status==='draft'?'Borrador guardado. Solo lo ve administración.':'Publicación archivada. Puedes recuperarla desde Archivadas.')){onSaved(status);onClose()}}
 return <Dialog title={post?uiText("Editar publicación"):uiText("Nueva publicación")} onClose={onClose} className="publication-editor"><p className="dialog-lead">{uiText("Escribe el mensaje y elige quién podrá verlo.")}</p><form onSubmit={e=>{e.preventDefault();void save('published')}}><fieldset disabled={busy}><label className="field-label" htmlFor="publication-title">{uiText("Título")}</label><input id="publication-title" className="input" value={title} required minLength={4} maxLength={100} onChange={e=>setTitle(e.target.value)} placeholder={uiText("Título de la publicación")}/><label className="field-label" htmlFor="publication-body">{uiText("Tu mensaje")}</label><textarea id="publication-body" value={body} required minLength={10} maxLength={1500} onChange={e=>setBody(e.target.value)} placeholder={uiText("Escribe tu mensaje…")}/><span className="character-count">{body.length}/1500</span><label className="field-label">{uiText("¿Quién lo verá?")}<select className="input" value={audience} onChange={e=>setAudience(e.target.value as Publication['audience'])}>{Object.entries(audienceLabels).map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label><p className="subtle-copy">{uiText("Administración también puede verlo. El mensaje se muestra dentro del Hub.")}</p><details className="publication-preview"><summary><Eye size={17}/>{" " + uiText("Vista previa")}</summary><article><span>{audienceLabels[audience]}</span><h3>{title||uiText("Tu título aparecerá aquí")}</h3><p>{body||uiText("Tu mensaje aparecerá aquí.")}</p></article></details>{error&&<p className="error" role="alert">{error}</p>}<div className="publication-editor-actions"><button type="button" className="secondary-button" disabled={busy||!valid} onClick={()=>void save(post?.status==='published'?'archived':'draft')}>{post?.status==='published'?uiText("Archivar"):uiText("Guardar borrador")} <FileText size={17}/></button><button className="primary" disabled={busy||!valid}>{busy?uiText("Guardando…"):post?.status==='published'?uiText("Publicar cambios"):uiText("Publicar")} <Send size={17}/></button></div></fieldset></form></Dialog>
}
export function LatestPublication({data,onOpen}:{data:HubData;onOpen:()=>void}) {
 const latest=data.publications.find(post=>post.status==='published')
 if(!latest)return null
 return <button className="latest-publication" onClick={onOpen}><span><Megaphone size={21}/></span><div><small>{uiText("Publicación del equipo")}</small><b>{latest.title}</b></div><ArrowRight size={19}/></button>
}
function TextPublications({data,busy,error,action,onClearError,initialDraft,onDraftDone}:{initialDraft?:AssistantDraft;onDraftDone:()=>void;data:HubData;busy:boolean;error:string;action:HubAction;onClearError:()=>void}) {
 const admin=data.user.role==='admin',[filter,setFilter]=useState<Publication['status']>('published'),[editor,setEditor]=useState<Publication|'new'|null>(null)
 useEffect(()=>{if(initialDraft)setEditor('new')},[initialDraft])
 const posts=data.publications.filter(post=>!admin||post.status===filter)
 return <><div className="page-heading"><div><h1>{uiText("Publicaciones")}</h1><p>{admin?uiText("Novedades para Stars y anfitriones."):uiText("Novedades del equipo.")}</p></div>{admin&&<button className="primary" onClick={()=>{onClearError();setEditor('new')}}><Plus size={18}/>{" " + uiText("Agregar publicación")}</button>}</div>{admin&&<div className="publication-filters" aria-label={uiText("Estado de publicaciones")}>{(['published','draft','archived'] as const).map(status=><button key={status} aria-pressed={filter===status} onClick={()=>setFilter(status)}>{status==='published'?uiText("Publicadas"):status==='draft'?uiText("Borradores"):uiText("Archivadas")} <span>{data.publications.filter(post=>post.status===status).length}</span></button>)}</div>}{error&&!editor&&<p className="error" role="alert">{error}</p>}<div className="publication-list">{posts.map(post=><article className="publication-card" key={post.id}><div className="publication-meta"><span><Megaphone size={15}/>{audienceLabels[post.audience]}</span>{admin&&<small>{statusLabels[post.status]}</small>}</div><h2>{post.title}</h2><p>{post.body}</p><footer><span>{uiText("Por") + " "}{post.authorName}<small>{new Intl.DateTimeFormat('es',{day:'numeric',month:'short'}).format(new Date(post.updatedAt))}{post.version>1?uiPhrase(" · Editado por {0}", [post.updatedByName]):''}</small></span>{admin&&<button className="secondary-button" onClick={()=>{onClearError();setEditor(post)}}><Pencil size={15}/>{" " + uiText("Editar")}</button>}</footer></article>)}</div>{!posts.length&&<section className="friendly-empty"><Megaphone size={30}/><h2>{admin?filter==='draft'?uiText("No hay borradores"):filter==='archived'?uiText("Nada archivado por ahora"):uiText("Comparte la primera novedad"):uiText("No hay publicaciones")}</h2><p>{admin?uiText("Puedes escribir un borrador, revisarlo y publicarlo para el público que elijas."):uiText("Las publicaciones para tu cuenta aparecerán en este espacio.")}</p>{admin&&<button className="primary" onClick={()=>{onClearError();setEditor('new')}}>{uiText("Crear publicación") + " "}<Plus size={17}/></button>}</section>}{editor&&<PublicationEditor initialDraft={initialDraft} key={editor==='new'?(initialDraft?.key||'new'):editor.id} post={editor==='new'?undefined:editor} busy={busy} error={error} action={action} onSaved={setFilter} onClose={()=>{setEditor(null);onClearError();if(initialDraft)onDraftDone()}}/>}</>
}

export default function Publications(props: Parameters<typeof TextPublications>[0]) {
 const [videoView,setVideoView]=useState(false)
 const showingVideos=videoView&&!props.initialDraft
 return <>
  <div className="publication-filters" role="group" aria-label={uiText('Publicaciones')}>
   <button type="button" aria-pressed={!showingVideos} onClick={()=>{props.onClearError();setVideoView(false)}}>{uiText('Novedades')}</button>
   <button type="button" aria-pressed={showingVideos} onClick={()=>{props.onClearError();setVideoView(true)}}>{uiText('Videos y experiencias')}</button>
  </div>
  {showingVideos
   ? <VideoPublications videos={props.data.videoPublications??[]} role={props.data.user.role} busy={props.busy} error={props.error} action={props.action} onClearError={props.onClearError}/>
   : <TextPublications {...props}/>}
 </>
}
