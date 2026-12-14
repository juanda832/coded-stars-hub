'use client'

import {useEffect,useRef,useState} from 'react'
import dynamic from 'next/dynamic'

function Placeholder() {
  return <div aria-hidden="true" className="album-placeholder">
    <div className="destination-photo-grid editorial-photo-grid"/>
  </div>
}
const Gallery = dynamic(()=>import('./ProgramPhotoGallery'), {loading:Placeholder})

export default function DeferredAlbum({program}:{program:string}) {
  const target = useRef<HTMLDivElement>(null)
  const [near,setNear] = useState(false)
  useEffect(()=>{
    if (!target.current || !('IntersectionObserver' in window)) {
      setNear(true)
      return
    }
    const observer = new IntersectionObserver(entries=>{
      if(entries.some(entry=>entry.isIntersecting)) {
        observer.disconnect()
        setNear(true)
      }
    }, {rootMargin:'180px 0px'})
    observer.observe(target.current)
    return ()=>observer.disconnect()
  },[])
  return <div ref={target} className="star-album">
    {near ? <Gallery key={program} program={program}/> : <Placeholder/>}
  </div>
}
