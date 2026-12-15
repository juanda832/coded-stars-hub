'use client'
import { useEffect, useRef } from 'react'
import { uiLanguage, uiText } from '@/lib/ui-language'

import Image from 'next/image'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { albumFor } from '@/lib/visual-gallery'
import Dialog from './Dialog'

export default function ProgramPhotoViewer({program,photoId,onSelect,onClose}:{program:string;photoId:string;onSelect:(id:string)=>void;onClose:()=>void}) {
 const photos=albumFor(program,uiLanguage()==='en'),index=Math.max(0,photos.findIndex(item=>item.id===photoId)),photo=photos[index]
 const swipe=useRef<{x:number;y:number}|null>(null)
 const strip=useRef<HTMLDivElement>(null)
 useEffect(()=>{
  const row=strip.current
  const active=row?.querySelector<HTMLElement>('button[aria-pressed=true]')
  if(!row||!active)return
  const frame=row.getBoundingClientRect(), thumb=active.getBoundingClientRect()
  if(thumb.left<frame.left+4 || thumb.right>frame.right-4)
   row.scrollLeft += thumb.left-frame.left+(thumb.width-frame.width)/2
 },[photo.id])
 useEffect(()=>{
  function onKey(event:KeyboardEvent) {
   if(event.altKey||event.metaKey||event.ctrlKey||event.shiftKey)return
   if(event.key!=='ArrowLeft'&&event.key!=='ArrowRight')return
   event.preventDefault()
   move(event.key==='ArrowLeft'?-1:1)
  }
  window.addEventListener('keydown',onKey)
  return ()=>window.removeEventListener('keydown',onKey)
 })
 function move(direction:number){onSelect(photos[(index+direction+photos.length)%photos.length].id)}
 return <Dialog title={uiText(photo.place)} onClose={onClose} className="orlando-photo-viewer destination-photo-viewer">
  <figure onTouchStart={e=>{const finger=e.touches[0]; swipe.current=e.touches.length===1?{x:finger.clientX,y:finger.clientY}:null}}
    onTouchCancel={()=>{swipe.current=null}} onTouchEnd={e=>{
      const first=swipe.current;swipe.current=null
      if(!first||!e.changedTouches[0])return
      const dx=e.changedTouches[0].clientX-first.x,dy=e.changedTouches[0].clientY-first.y
      if(Math.abs(dx)>60&&Math.abs(dx)>Math.abs(dy)*1.6)move(dx<0?1:-1)
    }}><Image key={photo.id} src={photo.src} width={photo.width} height={photo.height} alt={uiText(photo.alt)} sizes="(max-width:700px) 95vw, 850px"/><figcaption><p>{uiText(photo.caption)}</p><span>{uiText("Foto:") + " "}<a href={photo.source} target="_blank" rel="noopener noreferrer">{photo.author}</a> · <a href={photo.licenseUrl} target="_blank" rel="noopener noreferrer">{photo.license}</a></span></figcaption></figure>
  <div className="orlando-viewer-nav"><button className="secondary-button" onClick={()=>move(-1)}><ArrowLeft size={16}/>{" " + uiText("Anterior")}</button><span aria-live="polite">{index+1}{" " + uiText("de") + " "}{photos.length}</span><button className="secondary-button" onClick={()=>move(1)}>{uiText("Siguiente") + " "}<ArrowRight size={16}/></button></div>
  <div ref={strip} role="group" className="orlando-viewer-thumbnails" aria-label={uiText("Elegir una fotografía")}>{photos.map(item=><button key={item.id} aria-label={uiText("Ver foto:") + " "+uiText(item.title)} aria-pressed={photo.id===item.id} onClick={()=>onSelect(item.id)}><Image src={item.src} width={item.width} height={item.height} alt="" sizes="64px" loading="lazy" fetchPriority="low"/></button>)}</div>
  <p className="orlando-gallery-note">{uiText("Fotos de referencia. Las visitas y actividades dependen de la edición.") + " "}<a href="/photo-credits" target="_blank" rel="noopener noreferrer">{uiText("Créditos de las imágenes")}</a></p>
 </Dialog>
}
