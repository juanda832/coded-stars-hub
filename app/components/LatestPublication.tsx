import { uiText } from '@/lib/ui-language'
import { ArrowRight, Megaphone } from 'lucide-react'
import type { HubData } from '@/lib/types'

export function LatestPublication({data,onOpen}:{data:HubData;onOpen:()=>void}) {
 const latest=data.publications.find(post=>post.status==='published')
 if(!latest)return null
 return <button className="latest-publication" onClick={onOpen}><span><Megaphone size={21}/></span><div><small>{uiText("Publicación del equipo")}</small><b>{latest.title}</b></div><ArrowRight size={19}/></button>
}
