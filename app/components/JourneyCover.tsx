'use client'

import Image from 'next/image'
import {useState} from 'react'
import {ArrowDown, ChevronLeft, ChevronRight, Camera, Clapperboard} from 'lucide-react'
import type {ExperienceProgram} from '@/lib/program-experiences'
import type {VideoPublication} from '@/lib/audiovisual'
import {uiLanguage} from '@/lib/ui-language'
import {VideoDialog, videoTime} from './VideoExperiences'

const chapters = {
 Orlando:[
  ['crew-three','Antes del despegue','Before liftoff','De la plataforma al espacio, ¿qué parte del viaje te da curiosidad?','From launch pad to orbit, what part of the journey makes you curious?'],
  ['island-light','Física en el parque','Physics at the park','¿En qué momento de una atracción cambia lo que sientes?','At what point on a ride does the sensation change?'],
  ['eola-sunset','La ciudad junto al lago','The city by the lake','¿Qué detalle de una ciudad le contarías a alguien que nunca ha estado allí?','Which detail would you share with someone who has never been there?'],
 ],
 London:[
  ['thames','Londres desde el río','London from the river','¿Cómo diseñarías un puente por el que también pasan barcos?','How would you design a bridge that also lets ships through?'],
  ['hope','Ciencia a gran escala','Science at scale','¿Qué revela el esqueleto de una ballena sobre cómo se mueve?','What does a whale’s skeleton tell you about how it moves?'],
  ['radcliffe','Una tarde en Oxford','An afternoon in Oxford','Si tuvieras una biblioteca entera para ti, ¿qué investigarías?','If you had a whole library to yourself, what would you research?'],
 ],
 Tokyo:[
  ['skytree','Tokio y el monte Fuji','Tokyo and Mount Fuji','¿Qué te llama la atención al ver la ciudad desde lejos?','What catches your eye when you see the city from afar?'],
  ['yurikamome','Una ciudad en movimiento','A city in motion','¿Cómo diseñarías un tren que se mueve sin conductor?','How would you design a train that runs without a driver?'],
  ['meguro','Primavera en Meguro','Spring in Meguro','¿Dónde reservarías un lugar para la naturaleza en una ciudad así?','Where would you make room for nature in a city like this?'],
 ],
} as const

export default function JourneyCover({program,videos}:{program:ExperienceProgram;videos:VideoPublication[]}){
 const en=uiLanguage()==='en'
 const [index,setIndex]=useState(0)
 const [filmId,setFilmId]=useState('')
 const list=chapters[program], item=list[index]
 const film=videos.find(v=>v.video.origin==='coded')??videos[0]
 const opened=videos.find(v=>v.id===filmId)
 return <div className="journey-window">
  <Image key={item[0]} alt="" src={'/photos/visual/'+item[0]+'.webp'} fill loading="lazy" sizes="(max-width:900px) 94vw, 1070px" style={{objectPosition:program==='Tokyo'?'64% 55%':'50% 48%'}}/>
  <div className="journey-tools">
   <a href={'/photo-credits#'+item[0]} target="_blank" rel="noopener noreferrer"><Camera size={15}/>{en?'Reference photo':'Foto de referencia'}</a>
   <div>
    <button type="button" aria-label={en?'Previous scene':'Escena anterior'} onClick={()=>setIndex((index+list.length-1)%list.length)}><ChevronLeft size={19}/></button>
    <span>0{index+1} / 0{list.length}</span>
    <button type="button" aria-label={en?'Next scene':'Siguiente escena'} onClick={()=>setIndex((index+1)%list.length)}><ChevronRight size={19}/></button>
   </div>
  </div>
  <div className="journey-info" aria-live="polite" aria-atomic="true">
    <h3>{item[en?2:1]}</h3><p>{item[en?4:3]}</p>
  </div>
  <div className="journey-actions">
   {film&&<button type="button" onClick={()=>setFilmId(film.id)}><Clapperboard size={17}/>{en?'View video':'Ver video'}{film.video.duration?' · '+videoTime(film.video.duration):''}</button>}
   <button type="button" onClick={e=>e.currentTarget.closest('.experience-spotlight')?.querySelector('.star-album')?.scrollIntoView({block:'start'})}>{en?'Photo album':'Álbum de fotos'}<ArrowDown size={15}/></button>
  </div>
  {opened&&<VideoDialog key={opened.video.source.url} post={opened} onClose={()=>setFilmId('')}/>}
 </div>
}
