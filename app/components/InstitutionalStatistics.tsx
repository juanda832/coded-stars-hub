'use client'

import { useState } from 'react'
import {uiLanguage} from '@/lib/ui-language'
import type {HubData} from '@/lib/types'
import dynamic from 'next/dynamic'
import HubInsights from './HubInsights'
import './institutional-report.css'
const InstitutionalReports=dynamic(()=>import('./InstitutionalReports'),{loading:()=> <p role="status">{uiLanguage()==='en'?'Loading report…':'Cargando informe…'}</p>})
export default function InstitutionalStatistics({data,onFollowUp}:{data:HubData;onFollowUp:()=>void}){
 const [report,setReport]=useState(false)
 const en=uiLanguage()==='en'
 return <>
  <div className="institutional-tabs" role="group" aria-label={en?'Statistics view':'Vista de estadísticas'}>
   <button className="secondary-button" aria-pressed={!report} onClick={()=>setReport(false)}>{en?'Summary':'Resumen'}</button>
   <button className="secondary-button" aria-pressed={report} onClick={()=>setReport(true)}>{en?'Period report':'Informe por período'}</button>
  </div>
  {report?<InstitutionalReports/>:<HubInsights data={data} onFollowUp={onFollowUp}/>}
 </>
}
