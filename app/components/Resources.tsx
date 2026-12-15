'use client'
import {resourceScene} from '@/lib/visual-preferences'
import {SectionPhoto} from './StarPhotography'
import {workspaceFetch} from '@/lib/workspace-fetch'
import { useContext, useEffect, useRef, useState, type FormEvent } from 'react'
import { BookOpen, Bookmark, ExternalLink, Plus, Search, Sparkles } from 'lucide-react'
import type { HubData } from '@/lib/types'
import { matchesAcademySearch } from '@/lib/academy-ui'
import { resourceCategories, resourceLevels, resourceTypes, resourceLanguages, resourceOrigins, resourceCosts, orderedResources, type AcademicResource } from '@/lib/resources'
import { LanguageContext } from './LanguagePicker'
import Dialog from './Dialog'
import './academy-modules.css'

const labels:Record<string,[string,string]>={
 programming:['Programación','Programming'],ai:['Inteligencia artificial','Artificial intelligence'],robotics:['Robótica','Robotics'],math:['Matemáticas','Mathematics'],engineering:['Ingeniería','Engineering'],research:['Investigación','Research'],entrepreneurship:['Emprendimiento','Entrepreneurship'],finance:['Finanzas','Finance'],leadership:['Liderazgo','Leadership'],communication:['Comunicación','Communication'],competitions:['Competencias','Competitions'],testimonies:['Testimonios','Testimonies'],tutorials:['Tutoriales del Hub','Hub tutorials'],
 beginner:['Inicial','Beginner'],intermediate:['Intermedio','Intermediate'],advanced:['Avanzado','Advanced'],all:['Todos los niveles','All levels'],
 course:['Curso','Course'],guide:['Guía','Guide'],activity:['Actividad','Activity'],video:['Video','Video'],reference:['Material de referencia','Reference'],
 es:['Español','Spanish'],en:['Inglés','English'],multiple:['Varios idiomas','Multiple languages'],other:['Otro idioma','Other language'],
 external:['Recurso externo','External resource'],coded:['Fuente oficial de CODED','Official CODED source'],hub:['Material del Hub','Hub material'],
 free:['Acceso gratuito','Free access'],optional:['Puede tener costos opcionales','Optional costs may apply'],paid:['De pago','Paid'],unknown:['Costo sin verificar','Cost unverified'],
 draft:['Borrador','Draft'],published:['Publicado','Published'],archived:['Archivado','Archived'],
}
type T=(es:string,en:string)=>string
function label(value:string,t:T){return labels[value]?t(...labels[value]):value}
function safeError(error:unknown,t:T){
 const code=error instanceof Error?error.message:''
 if(code==='duplicate')return t('Ya existe un recurso con ese enlace.','A resource with this link already exists.')
 if(code==='reviewNeeded')return t('Confirma la revisión de las fuentes y agrega una nota.','Confirm the source review and add a note.')
 if(code==='invalidLink')return t('Revisa el enlace y la fuente original. Utiliza direcciones HTTPS válidas.','Check the link and original source. Use valid HTTPS addresses.')
 if(code==='costNeeded')return t('Especifica los posibles costos.','Describe possible costs.')
 if(code==='stale')return t('El recurso cambió. Actualiza antes de volver a editar.','The resource changed. Refresh before editing again.')
 if(code==='invalid')return t('Revisa los campos obligatorios.','Check the required fields.')
 return t('No se pudo guardar o cargar la información. Intenta nuevamente.','Could not load or save the information. Please try again.')
}

function ResourceEditor({item,t,busy,error,stale,onRefresh,onClose,onSave}:{item:AcademicResource|null;t:T;busy:boolean;error:string;stale:boolean;onRefresh:()=>void;onClose:()=>void;onSave:(payload:Record<string,unknown>)=>void}){
 const limits:Record<string,number>={title:140,englishTitle:140,organization:130,costNote:300,englishCostNote:300,link:1200,source:1200}
 const fields=(key:string,label:string,defaultValue='',type='text',required=false)=> <label>{label}<input name={key} type={type} defaultValue={defaultValue} required={required} maxLength={limits[key]}/></label>
 const options=(key:string,title:string,values:readonly string[],value?:string)=><label>{title}<select name={key} defaultValue={value??values[0]}>{values.map(option=><option key={option} value={option}>{label(option,t)}</option>)}</select></label>
 function submit(event:FormEvent<HTMLFormElement>){
  event.preventDefault()
  const fd=new FormData(event.currentTarget)
  const status=(event.nativeEvent as SubmitEvent).submitter?.getAttribute('value')??'draft'
  onSave({...Object.fromEntries(fd),action:'save',id:item?.id,version:item?.version,status,featured:fd.has('featured'),confirmed:fd.has('confirmed')})
 }
 return <Dialog title={item?t('Editar recurso','Edit resource'):t('Nuevo recurso','New resource')} onClose={onClose} className="academy-editor">
 <form className="academy-form" onSubmit={submit}>
  <div className="academy-fields">
   {fields('title',t('Título','Title'),item?.title,'text',true)}
   <label>{t('Descripción','Description')}<textarea name="description" defaultValue={item?.description} maxLength={700}/></label>
   {fields('organization',t('Organización autora','Publishing organization'),item?.organization)}
   {options('origin',t('Origen','Origin'),resourceOrigins,item?.origin)}
   {options('category',t('Categoría','Category'),resourceCategories,item?.category)}
   {options('level',t('Nivel','Level'),resourceLevels,item?.level)}
   {options('type',t('Tipo','Type'),resourceTypes,item?.type)}
   {options('language',t('Idioma del recurso','Resource language'),resourceLanguages,item?.language)}
   {options('cost',t('Costo','Cost'),resourceCosts,item?.cost)}
   {fields('costNote',t('Condiciones o costos','Cost or access conditions'),item?.costNote)}
   {fields('link',t('Enlace al recurso','Resource link'),item?.link)}
   {fields('source',t('Fuente original','Original source'),item?.source)}
  </div>
  <details className="academy-form-details"><summary>{t('Traducciones opcionales','Optional translations')}</summary><div className="academy-fields">
   {fields('englishTitle',t('Título en inglés (opcional)','English title (optional)'),item?.englishTitle)}
   <label>{t('Descripción en inglés (opcional)','English description (optional)')}<textarea name="englishDescription" defaultValue={item?.englishDescription} maxLength={700}/></label>
   {fields('englishCostNote',t('Condiciones en inglés (opcional)','English conditions (optional)'),item?.englishCostNote)}
  </div></details>
  <label className="academy-check"><input type="checkbox" name="featured" defaultChecked={item?.featured}/> {t('Destacar recurso','Feature resource')}</label>
  <div className="academy-review">
   <h3>{t('Revisión editorial','Editorial review')}</h3>
   <p>{t('Antes de publicar revisa el contenido, su origen, sus condiciones y que sea apropiado para estudiantes.','Before publishing, review content, origin, terms and suitability for students.')}</p>
   <label>{t('Nota interna de revisión','Internal review note')}<textarea name="reviewNote" defaultValue={item?.editorNote??item?.review?.note??''} maxLength={600}/></label>
   <label className="academy-check"><input type="checkbox" name="confirmed"/> {t('He revisado el recurso y su fuente original.','I have reviewed the resource and its original source.')}</label>
  </div>
  {error&&<p role="alert" className="academy-error">{error}{stale&&<> <button type="button" className="text-link" onClick={onRefresh}>{t('Actualizar biblioteca','Refresh library')}</button></>}</p>}
  <div className="academy-actions"><button className="primary" type="submit" value="published" disabled={busy}>{t('Revisar y publicar','Review and publish')}</button><button className="secondary-button" type="submit" value="draft" disabled={busy}>{t('Guardar borrador','Save draft')}</button></div>
 </form></Dialog>
}

export default function Resources({data}:{data:HubData}){
 const language=useContext(LanguageContext),t:T=(es,en)=>language==='en'?en:es
 const admin=data.user.role==='admin'
 const scope=data.user.id+':'+data.user.role+':'+(data.user.reviewer?.id??'main'),scopeRef=useRef(scope)
 scopeRef.current=scope
 const [loadedScope,setLoadedScope]=useState(''),[page,setPage]=useState(1)
 const [items,setItems]=useState<AcademicResource[]>([]),[favorites,setFavorites]=useState<string[]>([])
 const [query,setQuery]=useState(''),[category,setCategory]=useState(''),[level,setLevel]=useState(''),[resourceLanguage,setResourceLanguage]=useState(''),[freeOnly,setFreeOnly]=useState(false),[status,setStatus]=useState('published'),[savedOnly,setSavedOnly]=useState(false)
 const [loading,setLoading]=useState(true),[error,setError]=useState(''),[busy,setBusy]=useState(false),[toast,setToast]=useState('')
 const [editor,setEditor]=useState<AcademicResource|'new'|null>(null),[archiving,setArchiving]=useState<AcademicResource|null>(null),[reload,setReload]=useState(0)
 useEffect(()=>{
  const controller=new AbortController()
  setPage(1);setLoading(true);setItems([]);setFavorites([]);setError('');setLoadedScope('');setEditor(null);setArchiving(null);setBusy(false);setToast('')
  void(async()=>{try{
   const res=await workspaceFetch('/api/resources',{cache:'no-store',signal:controller.signal});const result=await res.json()
   if(!res.ok)throw new Error(result.error)
   if(!controller.signal.aborted){setItems(result.items);setFavorites(result.favorites);setLoadedScope(scope)}
  }catch(e){if(!controller.signal.aborted)setError(e instanceof Error?e.message:'unavailable')}
  finally{if(!controller.signal.aborted)setLoading(false)}})()
  return()=>controller.abort()
 },[scope,reload])
 async function mutate(payload:Record<string,unknown>){
  setBusy(true);setError('');setToast('')
  try{
   const res=await workspaceFetch('/api/resources',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),signal:AbortSignal.timeout(12000)})
   const result=await res.json()
   if(scopeRef.current!==scope)return
   if(!res.ok){throw new Error(result.error)}
   if(result.favorite){const f=result.favorite;setFavorites(current=>f.active?[...new Set([...current,f.id])]:current.filter(id=>id!==f.id))}
   else{const value:AcademicResource=result.item;setItems(current=>orderedResources([...current.filter(x=>x.id!==value.id),value]));setPage(1);setStatus(value.status);setCategory('');setLevel('');setResourceLanguage('');setFreeOnly(false);setQuery('');setSavedOnly(false);setEditor(null);setArchiving(null);setToast(t('Recurso guardado.','Resource saved.'))}
  }catch(e){if(scopeRef.current===scope)setError(e instanceof Error?e.message:'unavailable')}finally{if(scopeRef.current===scope)setBusy(false)}
 }
 const resetFilters=()=>{setPage(1);setCategory('');setLevel('');setResourceLanguage('');setFreeOnly(false);setQuery('');setStatus(admin?'':'published');setSavedOnly(false)}
 const hasFilters=Boolean(query.trim()||category||level||resourceLanguage||freeOnly||savedOnly||(admin&&status!=='published'&&status!==''))
 const visible=(loadedScope===scope?items:[]).filter(item=>(!category||item.category===category)&&(!level||item.level===level||item.level==='all')&&(!resourceLanguage||item.language===resourceLanguage||((resourceLanguage==='es'||resourceLanguage==='en')&&item.language==='multiple'))&&(!freeOnly||item.cost==='free')&&(!admin||!status||item.status===status)&&(!savedOnly||favorites.includes(item.id))&&matchesAcademySearch(query,[item.title,item.englishTitle,item.description,item.englishDescription,item.organization,...(labels[item.category]??[])]))
 const pageSize=12,pageCount=Math.max(1,Math.ceil(visible.length/pageSize)),currentPage=Math.min(page,pageCount),pageStart=(currentPage-1)*pageSize
 const pageItems=visible.slice(pageStart,pageStart+pageSize)
 useEffect(()=>{if(page>pageCount)setPage(pageCount)},[page,pageCount])
 const close=()=>{if(!busy){setEditor(null);setArchiving(null);setError('')}}
 const openLink=(href:string)=>href.startsWith('/#')?{}:{target:'_blank',rel:'noopener noreferrer'}
 return <section className="academy-page" aria-labelledby="resources-title">
  <header className={data.user.role==='star'?'academy-header illustrated-heading':'academy-header'}><div><span className="academy-eyebrow"><BookOpen size={16}/> {t('Aprende a tu ritmo','Learn at your own pace')}</span><h1 id="resources-title">{t('Biblioteca académica','Academic library')}</h1><p>{t('Aprende a tu ritmo con materiales del Hub y fuentes externas revisadas.','Learn at your own pace with Hub materials and reviewed external sources.')}</p></div>{data.user.role==='star'&&<SectionPhoto scene="hive" focus="50% 52%"/>}{admin&&<button className="primary" disabled={loading||loadedScope!==scope} onClick={()=>{setEditor('new');setError('')}}><Plus size={18}/> {t('Agregar recurso','Add resource')}</button>}</header>
  <div className="academy-filters">
   <label className="academy-search"><Search size={17}/><span className="academy-visually-hidden">{t('Buscar recursos','Search resources')}</span><input placeholder={t('Busca un tema o recurso','Search for a topic or resource')} value={query} onChange={e=>{setPage(1);setQuery(e.target.value)}}/></label>
   <label><span>{t('Categoría','Category')}</span><select value={category} onChange={e=>{setPage(1);setCategory(e.target.value)}}><option value="">{t('Todas','All categories')}</option>{resourceCategories.map(value=><option key={value} value={value}>{label(value,t)}</option>)}</select></label>
   <label><span>{t('Nivel','Level')}</span><select value={level} onChange={e=>{setPage(1);setLevel(e.target.value)}}><option value="">{t('Cualquiera','Any level')}</option>{resourceLevels.filter(x=>x!=='all').map(value=><option key={value} value={value}>{label(value,t)}</option>)}</select></label>
   <label><span>{t('Idioma del recurso','Resource language')}</span><select value={resourceLanguage} onChange={e=>{setPage(1);setResourceLanguage(e.target.value)}}><option value="">{t('Todos los idiomas','Any language')}</option>{resourceLanguages.map(value=><option key={value} value={value}>{label(value,t)}</option>)}</select></label>
   {admin&&<label><span>{t('Estado','Status')}</span><select value={status} onChange={e=>{setPage(1);setStatus(e.target.value)}}><option value="">{t('Todos','All')}</option>{['published','draft','archived'].map(x=><option key={x} value={x}>{label(x,t)}</option>)}</select></label>}
   <button className="secondary-button" type="button" aria-pressed={freeOnly} onClick={()=>{setPage(1);setFreeOnly(value=>!value)}}>{t('Solo acceso gratuito','Free access only')}</button>
   <button className="secondary-button" aria-pressed={savedOnly} onClick={()=>{setPage(1);setSavedOnly(x=>!x)}}><Bookmark size={16} fill={savedOnly?'currentColor':'none'}/>{t('Mis guardados','My saved resources')}</button>
  </div>
  <p className="academy-sources-note">{t('Los recursos externos pertenecen a sus organizaciones; no implican alianzas con CODED.','External resources belong to their publishers; they do not imply partnerships with CODED.')}</p>
  {toast&&<p role="status" className="academy-success">{toast}</p>}
  {error&&!editor&&!archiving&&<p role="alert" className="academy-error">{safeError(new Error(error),t)} <button className="text-link" onClick={()=>setReload(x=>x+1)}>{t('Reintentar','Retry')}</button></p>}
  {!loading&&loadedScope===scope&&<div className="academy-results-bar"><p role="status">{visible.length===1?t('1 recurso','1 resource'):visible.length+' '+t('recursos','resources')}</p>{hasFilters&&<button type="button" className="text-link" onClick={resetFilters}>{t('Limpiar filtros','Clear filters')}</button>}</div>}
  {loading?<p role="status">{t('Cargando biblioteca…','Loading library…')}</p>:loadedScope!==scope?null:visible.length===0?<div className="academy-empty"><BookOpen size={28}/><h2>{t('No hay recursos para esta búsqueda','No resources match your search')}</h2><p>{t('Cambia los filtros o consulta la biblioteca completa.','Change the filters or browse the full library.')}</p><button className="secondary-button" onClick={resetFilters}>{t('Ver todos','View all')}</button></div>:<><div className="academy-grid" id="resources-cards">
   {pageItems.map(item=><article key={item.id} className="academy-card">
    {data.user.role==='star'&&<SectionPhoto scene={resourceScene(item.id,item.category)} focus="50% 48%"/>}
    <div className="academy-card-top"><div className="academy-badges"><span>{label(item.category,t)}</span><span>{label(item.origin,t)}</span>{item.featured&&<span><Sparkles size={13}/>{t('Destacado','Featured')}</span>}{admin?<span>{label(item.status,t)}</span>:<span>{t('Fuente revisada','Source reviewed')}</span>}</div>{item.status==='published'&&<button disabled={busy} className="academy-bookmark" aria-label={(favorites.includes(item.id)?t('Quitar de guardados','Remove from saved'):t('Guardar recurso','Save resource'))+': '+(language==='en'?item.englishTitle||item.title:item.title)} title={favorites.includes(item.id)?t('Quitar de guardados','Remove from saved'):t('Guardar recurso','Save resource')} aria-pressed={favorites.includes(item.id)} onClick={()=>void mutate({action:'favorite',id:item.id,active:!favorites.includes(item.id)})}><Bookmark size={20} fill={favorites.includes(item.id)?'currentColor':'none'}/></button>}</div>
    <h2>{language==='en'?item.englishTitle||item.title:item.title}</h2>
    <p className="academy-source-name">{item.organization}</p>
    <p>{language==='en'?item.englishDescription||item.description:item.description}</p>
    <dl className="academy-details"><div><dt>{t('Nivel','Level')}</dt><dd>{label(item.level,t)}</dd></div><div><dt>{t('Formato','Format')}</dt><dd>{label(item.type,t)}</dd></div><div><dt>{t('Idioma','Language')}</dt><dd>{label(item.language,t)}</dd></div><div><dt>{t('Costo','Cost')}</dt><dd>{label(item.cost,t)}</dd></div></dl>
    {(item.costNote||item.englishCostNote)&&<p className="academy-note">{language==='en'?item.englishCostNote||item.costNote:item.costNote}</p>}
    <div className="academy-actions">
     {item.status==='published'&&<a className="primary" href={item.link} {...openLink(item.link)}>{t('Abrir recurso','Open resource')} <ExternalLink size={15}/></a>}
     {item.source&&item.source!==item.link&&<a className="text-link" href={item.source} {...openLink(item.source)}>{t('Fuente original','Original source')} <ExternalLink size={14}/></a>}
     {admin&&<button className="secondary-button" onClick={()=>{setError('');setEditor(item)}}>{t('Editar','Edit')}</button>}
     {admin&&item.status!=='archived'&&<button className="text-link" onClick={()=>{setError('');setArchiving(item)}}>{t('Archivar','Archive')}</button>}
    </div>
   </article>)}
  </div>
  <nav className="academy-pagination" aria-label={t('Páginas de resultados','Result pages')}>
   <span role="status">{t(`${pageStart+1}–${Math.min(pageStart+pageSize,visible.length)} de ${visible.length}`,`${pageStart+1}–${Math.min(pageStart+pageSize,visible.length)} of ${visible.length}`)}</span>
   {pageCount>1&&<div>
    <button type="button" className="secondary-button" aria-controls="resources-cards" disabled={currentPage<=1} onClick={()=>setPage(currentPage-1)}>{t('Anterior','Previous')}</button>
    <span className="academy-page-index" aria-live="polite">{t(`Página ${currentPage} de ${pageCount}`,`Page ${currentPage} of ${pageCount}`)}</span>
    <button type="button" className="secondary-button" aria-controls="resources-cards" disabled={currentPage>=pageCount} onClick={()=>setPage(currentPage+1)}>{t('Siguiente','Next')}</button>
   </div>}
  </nav></>}
  {admin&&loadedScope===scope&&editor&&<ResourceEditor item={editor==='new'?null:editor} t={t} busy={busy} error={error?safeError(new Error(error),t):''} stale={error==='stale'} onRefresh={()=>setReload(x=>x+1)} onClose={close} onSave={payload=>void mutate(payload)}/>}
  {admin&&loadedScope===scope&&archiving&&<Dialog title={t('Archivar recurso','Archive resource')} onClose={close}><p>{t('Dejará de aparecer en la biblioteca de estudiantes. Podrás recuperarlo después.','It will no longer appear in the student library. You can restore it later.')}</p>{error&&<p role="alert" className="academy-error">{safeError(new Error(error),t)}{error==='stale'&&<> <button type="button" className="text-link" onClick={()=>setReload(x=>x+1)}>{t('Actualizar biblioteca','Refresh library')}</button></>}</p>}<div className="academy-actions"><button className="primary" disabled={busy} onClick={()=>void mutate({action:'archive',id:archiving.id,version:archiving.version})}>{t('Archivar','Archive')}</button><button className="secondary-button" disabled={busy} onClick={close}>{t('Cancelar','Cancel')}</button></div></Dialog>}
 </section>
}
