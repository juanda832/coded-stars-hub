'use client'
import { uiText } from '@/lib/ui-language'

import { useState } from 'react'
import Image from 'next/image'
import { ArrowUpRight } from 'lucide-react'
import { coverFor } from '@/lib/program-photos'
import { albumSize } from '@/lib/visual-covers'
import { programName } from '@/lib/program-labels'
import dynamic from 'next/dynamic'

const ProgramPhotoViewer = dynamic(()=>import('./ProgramPhotoViewer'))

const destinations=[{program:'Orlando',theme:'Parques y espacio'},{program:'London',theme:'Ciencia y proyectos'},{program:'Tokyo',theme:'Tecnología y cultura'}]
export default function ProgramPhotoShelf() {
 const [selected,setSelected]=useState<{program:string;photoId:string}|null>(null)
 return <section className="program-photo-shelf" aria-labelledby="program-photos-heading">
  <div className="section-heading"><h2 id="program-photos-heading">{uiText("Fotos de los programas")}</h2><span>{uiText("Orlando, Europa y Tokio")}</span></div>
  <div className="program-photo-shelf-grid">{destinations.map(({program,theme})=>{
   const photo=coverFor(program)
   return <button key={program} onClick={()=>setSelected({program,photoId:photo.id})} aria-label={programName(program)+" · "+uiText(theme)+" · "+uiText("Ver fotos de")+" "+programName(program)}><Image src={photo.src} width={photo.width} height={photo.height} alt="" sizes="(max-width:700px) 90vw, 450px" style={photo.focus?{objectPosition:photo.focus}:undefined}/><span className="destination-photo-gradient"/><span className="shelf-photo-count">{albumSize(program)}{" " + uiText("fotos")}</span><span className="shelf-photo-caption"><span><b>{programName(program)}</b><small>{uiText(theme)}</small></span><span className="shelf-photo-arrow"><ArrowUpRight size={22}/></span></span></button>
  })}</div>
  {selected&&<ProgramPhotoViewer program={selected.program} photoId={selected.photoId} onSelect={photoId=>setSelected({...selected,photoId})} onClose={()=>setSelected(null)}/>}
 </section>
}
