'use client'
import {useEffect,useRef,useState,type ReactNode} from 'react'

export default function NearView({id,children,artworkClass}:{id?:string;children:ReactNode;artworkClass?:string}) {
 const ref=useRef<HTMLDivElement>(null)
 const [visible,setVisible]=useState(false)
 useEffect(()=>{
  const el=ref.current
  if(!el||!('IntersectionObserver' in window)){setVisible(true);return}
  const observer=new IntersectionObserver(entries=>{
   if(entries.some(e=>e.isIntersecting)){setVisible(true);observer.disconnect()}
  },{rootMargin:'250px 0px'})
  observer.observe(el)
  return ()=>observer.disconnect()
 },[])
 return <div ref={ref} id={id} className={artworkClass} aria-hidden={artworkClass?true:undefined}>{visible&&children}</div>
}
