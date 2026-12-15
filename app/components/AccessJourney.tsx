'use client'

import {useContext, useState} from 'react'
import Image from 'next/image'
import {Camera, ChevronLeft, ChevronRight} from 'lucide-react'
import Brand from './Brand'
import {LanguageContext} from './LanguagePicker'
import './access-journey.css'

const covers = [
 {id:'skytree', es:'Tokio, Japón', en:'Tokyo, Japan', focus:'87% 50%'},
 {id:'crew-three', es:'Centro Espacial Kennedy, EE. UU.', en:'Kennedy Space Center, USA', focus:'56% 43%'},
 {id:'thames', es:'Londres, Reino Unido', en:'London, United Kingdom', focus:'33% 45%'},
]

export default function AccessJourney(){
 const [index, setIndex]=useState(0)
 const lang=useContext(LanguageContext)
 const en=lang==='en'
 const photo=covers[index]
 return <section className="access-story entry-journey" aria-label={en?'Program destinations':'Destinos de los programas'}>
  <Image key={photo.id} src={'/photos/visual/'+photo.id+'.webp'} alt="" fill
   loading="eager" fetchPriority="high" sizes="(max-width:760px) 100vw, 54vw" style={{objectPosition:photo.focus}}/>
  <Brand/>
  <div className="entry-text">
   <p>{en?'Your story':'Tu historia'}<br/><em>{en?'continues here.':'sigue aquí.'}</em></p>
   <span>{en?'Meet other Stars, prepare for your next JDP and share what you learned.':'Conecta con otros Stars, prepara tu próxima JDP y comparte lo que aprendiste.'}</span>
  </div>
  <div className="entry-caption">
   <a aria-live="polite" href={'/photo-credits#'+photo.id} target="_blank" rel="noopener noreferrer"><Camera size={16}/>{photo[lang]}</a>
   <div className="entry-progress" aria-hidden="true">{covers.map((c,i)=><span key={c.id} className={i===index?'current':''}/>)}</div>
   <button type="button" aria-label={en?'Previous destination':'Destino anterior'} onClick={()=>setIndex((index+2)%3)}><ChevronLeft size={19}/></button>
   <button type="button" aria-label={en?'Next destination':'Siguiente destino'} onClick={()=>setIndex((index+1)%3)}><ChevronRight size={19}/></button>
  </div>
 </section>
}
