'use client'

import { useState } from 'react'
import {uiLanguage} from '@/lib/ui-language'
import type {HubData} from '@/lib/types'
import dynamic from 'next/dynamic'
import HubInsights from './HubInsights'
const InstitutionalReports=dynamic(()=>import('./InstitutionalReports'))
export default function InstitutionalStatistics({data,onFollowUp}:{data:HubData;onFollowUp:()=>void}){
 const [report,setReport]=useState(false)
 const en=uiLanguage()==='en'
 return <>
  <div className="tabs" aria-label={en?'Statistics view':'Vista de estadísticas'}>
   <button className="secondary-button" aria-pressed={!report} onClick={()=>setReport(false)}>{en?'Summary':'Resumen'}</button>
   <button className="secondary-button" aria-pressed={report} onClick={()=>setReport(true)}>{en?'Period report':'Informe por período'}</button>
  </div>
  {report?<InstitutionalReports/>:<HubInsights data={data} onFollowUp={onFollowUp}/>}
 </>
}
