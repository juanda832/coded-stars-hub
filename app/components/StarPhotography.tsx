'use client'

import Image from 'next/image'
import {Camera} from 'lucide-react'
import {uiLanguage} from '@/lib/ui-language'
import {destinationCover} from '@/lib/visual-covers'
import {CommunityArtwork} from './HubArtwork'
import './star-photography.css'

export function StarCover({program, photoKey}:{program:string;photoKey:string}) {
  if(program !== 'Orlando' && program !== 'Tokyo' && program !== 'London') {
    return <CommunityArtwork program={program} photoKey={photoKey} eager/>
  }
  const photo = destinationCover(program, uiLanguage() === 'en')
  return <div className="community-artwork real-destination-photos destination-photo-single" aria-hidden="true">
    <div className="destination-photo-panel">
      <Image src={photo.src} alt="" width={photo.width} height={photo.height}
        sizes="(max-width:700px) calc(100vw - 32px), 480px"
        fetchPriority="high" loading="eager" style={{objectPosition:photo.focus}}/>
      <span>{photo.place}</span>
    </div>
  </div>
}

type Scene = 'crew-three'|'skytree'|'thames'|'makerspace'|'lab'|'memory'|'prototype'|'engineer'|'hackathon'|'compute'|'robot-control'|'workshop'|'chassis'|'alma'|'pi'|'rust'|'arena'|'sakura'|'electronics'|'formula'|'hive'|'orbit'|'ontario'|'laser'|'sunrise'|'rowing'|'summit'|'chip'|'la-silla'
export function SectionPhoto({scene, focus='center', wide=false}:{scene:Scene;focus?:string;wide?:boolean}) {
  const en = uiLanguage() === 'en'
  const labels:Partial<Record<Scene,string>> = {
    'la-silla':'ESO/P. Horálek',alma:'ALMA · ESO/B. Tafreshi',engineer:'NASA / Ben Smegelsky',
    hackathon:'Wikimania 2019',workshop:'ITK 2018',arena:'FIRST · 2025',chassis:'Formula Student 2023',
    orbit:'NASA · STS-116',
    sunrise:'NASA / Troy Cryder',
    rowing:en?'Rowing near Oxford':'Remo cerca de Oxford',
    ontario:'FIRST · Ontario 2018',
    formula:'Formula Student · KIT11e',
    summit:'Summit · Oak Ridge',
  }
  return <div className="star-scene" data-scene={scene}>
    <Image src={'/photos/visual/'+scene+'.webp'} alt="" fill loading="lazy"
      sizes={scene==='la-silla'||(wide&&scene!=='laser')?'(max-width:1100px) 94vw, 1070px':wide?'(max-width:760px) 94vw, 660px':'(max-width:760px) 94vw, 460px'}
      style={{objectPosition:focus}}/>
    <a className="star-scene-credit" href={'/photo-credits#'+scene} target="_blank" rel="noopener noreferrer">
      <Camera size={14} aria-hidden="true"/>{labels[scene] ?? (en?'Reference photo':'Foto de referencia')}
    </a>
  </div>
}

const guideScenes = ['rowing','sakura','prototype','sunrise'] as const
export function GuidePhoto({step}:{step:number}) {
  return <SectionPhoto wide scene={guideScenes[step]} focus={step===3?'50% 57%':'center'}/>
}
