'use client'

import { useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import { ChevronLeft, ChevronRight, Expand, Images } from 'lucide-react'
import { uiLanguage, uiText } from '@/lib/ui-language'
import { albumFor } from '@/lib/visual-gallery'
import ProgramPhotoViewer from './ProgramPhotoViewer'

// Spread the last few photos across groups to keep the mosaic height stable.
// For the current albums this gives 5/4/4/4 and 5/5/4, with no repetitions.
function photoGroups<T>(photos: readonly T[]) {
  const count = Math.ceil(photos.length / 5)
  const base = Math.floor(photos.length / count)
  const extra = photos.length % count
  return Array.from({length:count}, (_,index) => {
    const start = index * base + Math.min(index,extra)
    return photos.slice(start,start + base + (index < extra ? 1 : 0))
  })
}

export default function ProgramPhotoGallery({program}:{program:string}) {
  const en = uiLanguage() === 'en'
  const photos = albumFor(program,en)
  const [photoId,setPhotoId] = useState<string|null>(null)
  const [page,setPage] = useState(0)
  const grid = useRef<HTMLDivElement>(null)
  const restoreIndex = useRef<number|null>(null)
  useEffect(()=>{
    if(photoId || restoreIndex.current === null) return
    const target = grid.current?.querySelectorAll('button')[restoreIndex.current]
    restoreIndex.current = null
    target?.focus({preventScroll:true})
  },[photoId])
  const groups = photoGroups(photos)
  const pages = groups.length
  const visible = groups[page]
  function flip(step:number) { setPage(current=>(current + step + pages) % pages) }
  function close() {
    const selected = groups.findIndex(group=>group.some(item=>item.id===photoId))
    if(selected>=0 && selected!==page) {
      restoreIndex.current = groups[selected].findIndex(item=>item.id===photoId)
      setPage(selected)
    }
    setPhotoId(null)
  }
  return <>
    <div className="album-toolbar">
      <h3>{en?'Places to remember':'Lugares para recordar'}</h3>
      <div>
        <button type="button" aria-label={en?'Previous photo group':'Grupo de fotos anterior'} onClick={()=>flip(-1)}><ChevronLeft size={19}/></button>
        <span role="status" aria-atomic="true">{page+1} / {pages}</span>
        <button type="button" aria-label={en?'Next photo group':'Siguiente grupo de fotos'} onClick={()=>flip(1)}><ChevronRight size={19}/></button>
      </div>
    </div>
    <div ref={grid} className="destination-photo-grid editorial-photo-grid" role="group" aria-label={uiText('Fotos del programa')} data-count={visible.length}>
      {visible.map((item,index)=><button type="button" key={item.id}
        className={'destination-gallery-photo'+(index===0?' gallery-lead':'')}
        aria-label={uiText('Ampliar foto:')+' '+uiText(item.title)} onClick={()=>setPhotoId(item.id)}>
        <Image src={item.src} width={item.width} height={item.height} alt="" loading="lazy"
          sizes={index===0 || (visible.length===4 && index===3)?'(max-width:850px) 94vw, 570px':'(max-width:850px) 45vw, 285px'}
          style={{objectPosition:item.focus}}/>
        <span className="destination-photo-gradient"/>
        <span className="destination-gallery-caption"><b>{uiText(item.place)}</b></span>
        <span className="destination-photo-expand"><Expand size={16}/></span>
      </button>)}
    </div>
    <div className="destination-gallery-bottom">
      <span>{uiText('Fotografías de referencia de los lugares.')}</span>
      <button className="secondary-button" type="button" onClick={()=>setPhotoId(visible[0].id)}>
        <Images size={15}/>{en?'View all '+photos.length+' photos':'Ver las '+photos.length+' fotos'}
      </button>
    </div>
    {photoId && <ProgramPhotoViewer program={program} photoId={photoId} onSelect={setPhotoId} onClose={close}/>}
  </>
}
