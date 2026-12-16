'use client'
import {workspaceFetch} from '@/lib/workspace-fetch'

import { useState } from 'react'
import { Download, Printer, CalendarDays, BarChart3 } from 'lucide-react'
import { institutionalCsv } from '@/lib/institutional-report'
import type { InstitutionalReportData as Report } from '@/lib/institutional-report-store'
import { uiLanguage } from '@/lib/ui-language'
import './institutional-report.css'

type Copy=[string,string]
const choose=(copy:Copy,en:boolean)=>copy[en?1:0]
type Item={label:Copy;value:number|null;base?:number;detail?:Copy}
type ReportSection={title:Copy;items:Item[]}
const metric=(label:Copy,value:number|null,base?:number,detail?:Copy):Item=>({label,value,base,detail})
const activityNames:Record<string,Copy>={
  ai:['Inteligencia artificial','Artificial intelligence'],programming:['Programación','Programming'],robotics:['Robótica','Robotics'],finance:['Finanzas','Finance'],entrepreneurship:['Emprendimiento','Entrepreneurship'],leadership:['Liderazgo','Leadership'],communication:['Comunicación','Communication'],presentation:['Presentaciones','Presentation skills'],academic:['Orientación académica','Academic guidance'],steam:['STEAM','STEAM'],international:['Internacional','International'],other:['Otras','Other']
}
function reportSections(report: Report):ReportSection[]{
  const {jdp:j,activities:a,community:c,resources:r,projects:p,surveys:s,mentoring:m,pilot}=report
  return [
    {title:['Uso y valor del piloto','Pilot use and value'],items:[
      metric(['Stars distintos con solicitud','Unique Stars who applied'],pilot.applicants,undefined,['Uso: candidatos registrados en JDP de la cohorte; no usuarios activos totales.','Use: applicants recorded in the JDP cohort; not total active users.']),
      metric(['Confirmaciones vigentes de JDP','Current JDP confirmations'],pilot.confirmations,j.planned-j.cancelled),
      metric(['Testimonios reportados','Reported testimonies'],pilot.testimonies,undefined,['Valor: resultado reportado por un Star asignado; no implica que todas las JDP se hayan realizado.','Value: outcome reported by an assigned Star; does not imply that all JDPs were held.']),
      metric(['Asistencias registradas a talleres','Recorded workshop attendance'],pilot.workshopAttendance),
      metric(['Participantes en proyectos activos','Participants in active projects'],pilot.projectParticipants,undefined,['Stock al consultar; no es participación única en el período.','Current stock; not unique participation during the period.']),
      metric(['Errores reportados voluntariamente','Voluntarily reported errors'],pilot.reportedErrors,undefined,['Aportes de Revisión beta dentro del período. Cero no prueba ausencia de fallos.','Feedback submitted during the period. Zero does not prove absence of errors.']),
    ]},
    {title:['Operaciones JDP','JDP operations'],items:[
      metric(['JDP en el período','JDPs in period'],j.planned),
      metric(['Programadas o en vivo','Scheduled or live'],j.upcoming),
      metric(['Cerradas','Closed'],j.closed),
      metric(['Terminadas por horario, sin cerrar','Elapsed, not closed'],j.elapsedNotClosed),
      metric(['Canceladas','Cancelled'],j.cancelled),
      metric(['Realización reportada por anfitrión','Held, as reported by host'],j.held,j.reportable),
      metric(['No realizadas, según anfitrión','Not held, as reported by host'],j.notHeld,j.reportable),
      metric(['Realización sin información','Meeting outcome unknown'],j.missingHeld,j.reportable),
      metric(['Solicitudes de la cohorte','Applications for the cohort'],j.applications),
      metric(['Stars que solicitaron','Stars who applied'],j.uniqueApplicants),
      metric(['Confirmaciones vigentes','Current confirmations'],j.confirmations,j.planned-j.cancelled,['Se excluyen las JDP canceladas.','Cancelled JDPs are excluded.']),
      metric(['Asistencias reportadas por Star','Attendance reported by Star'],j.reportedAttending,j.closedAssigned),
      metric(['Ausencias reportadas por Star','Absences reported by Star'],j.reportedAbsent,j.closedAssigned),
      metric(['Testimonios reportados','Testimonies reported'],j.reportedTestimony,j.closedAssigned),
      metric(['Llegaron pero no tuvieron turno','Joined with no speaking slot'],j.reportedNoTurn,j.closedAssigned),
      metric(['Terminadas con Star sin respuesta','Ended with no Star report'],j.missingStarReports,j.closedAssigned),
      metric(['JDP con dificultades registradas','JDPs with reported issues'],j.incidents,j.planned),
      metric(['Reconfirmaciones observadas','Observed reconfirmations'],j.repeatedConfirmations,undefined,['Avisos de asignación repetidos; pueden incluir al mismo Star.','Repeated assignment notices may include the same Star.']),
      metric(['Mediana de solicitud a confirmación (min)','Median from application to confirmation (min)'],j.medianConfirmationMinutes,j.timedConfirmations,['Tiempo transcurrido. Solo confirmaciones vigentes con ambas fechas.','Elapsed time for current confirmations with both timestamps.']),
    ]},
    {title:['Talleres y actividades','Workshops and activities'],items:[
      metric(['Actividades en el período','Activities in period'],a.scheduled),
      metric(['Realizadas o cerradas','Completed or closed'],a.completed),
      metric(['Canceladas','Cancelled'],a.cancelled),
      metric(['Solicitudes','Applications'],a.applications),
      metric(['Confirmadas','Confirmed registrations'],a.confirmed),
      metric(['Asistencias registradas','Recorded attendance'],a.attended,a.attendanceBase),
      metric(['Ausencias registradas','Recorded absences'],a.absent,a.attendanceBase),
      metric(['Asistencia sin registrar','Attendance not recorded'],a.unrecorded,a.attendanceBase),
      metric(['Evaluaciones recibidas','Evaluations received'],a.evaluations,a.attendanceBase),
      metric(['Valoración promedio (1–5)','Average rating (1–5)'],a.averageEvaluation,a.evaluations,['Se presenta a partir de tres evaluaciones.','Shown with at least three evaluations.']),
      ...a.categories.map(item=>metric(activityNames[item.category]??[item.category,item.category],item.requests,undefined,['Solicitudes por categoría.','Applications by category.']))
    ]},
    {title:['Comunidad y desarrollo','Community and development'],items:[
      metric(['Generaciones registradas','Registered generations'],c.generations),
      metric(['Incorporaciones durante el período','Memberships added in period'],c.joined),
      metric(['Membresías verificadas al corte','Verified memberships at cutoff'],c.verifiedMemberships),
      metric(['Grupos pequeños sin desglose','Small cohorts without breakdown'],c.suppressedCohorts),
      metric(['Oportunidades con aprobación registrada','Opportunities with recorded approval'],c.opportunities),
      metric(['Entradas de trayectoria verificadas','Verified journey entries'],c.verifiedEntries),
      metric(['Proyectos activos al consultar','Projects active when queried'],p.active),
      metric(['Proyectos finalizados en el período','Projects completed in period'],p.completedInPeriod),
      metric(['Participantes únicos en proyectos activos','Unique participants in active projects'],p.participants),
      metric(['Intereses en proyectos','Expressions of interest'],p.interests),
      metric(['Recursos disponibles al consultar','Resources available when queried'],r.available),
      metric(['Recursos publicados en el período','Resources published in period'],r.publishedInPeriod)
    ]},
    {title:['Encuestas y revisión','Surveys and review'],items:[
      metric(['Encuestas publicadas de la cohorte','Published surveys in cohort'],s.surveys),
      metric(['Encuestas cerradas','Closed surveys'],s.closed),
      metric(['Respuestas en encuestas cerradas','Responses to closed surveys'],s.responses),
      ...Object.entries(m).filter((entry):entry is [string,number]=>typeof entry[1]==='number').map(([key,value])=>metric(
        ({ mentors:['Mentores de demostración','Demo mentors'],requests:['Solicitudes de mentoría','Mentoring requests'],confirmed:['Mentorías confirmadas','Confirmed mentoring'],completed:['Mentorías completadas','Completed mentoring'],cancelled:['Mentorías canceladas','Cancelled mentoring'],evaluations:['Mentorías evaluadas','Evaluated mentoring']} as Record<string,Copy>)[key]??[key,key],value))
    ]}
  ]
}

export default function InstitutionalReports(){
  const en=uiLanguage()==='en'
  const t=(es:string,english:string)=>en?english:es
  const now=new Date().toISOString()
  const [from,setFrom]=useState(now.slice(0,7)+'-01')
  const [to,setTo]=useState(now.slice(0,10))
  const [report,setReport]=useState<Report>()
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState('')
  const sections=report?reportSections(report):[]
  const caveat=t('JDP por fecha programada. Las respuestas afirmativas y los datos pendientes se cuentan por separado. Las cifras de catálogo reflejan su estado actual. Sin rastreo de clics, tiempos activos o abandonos.','JDPs by scheduled date. Affirmative responses and missing information are counted separately. Catalog figures reflect current status. No click tracking, active time or abandonment measurement.')
  async function load(event:React.FormEvent){
    event.preventDefault()
    setBusy(true)
    setReport(undefined)
    setError('')
    try{
      const next=await workspaceFetch('/api/institutional-report?'+new URLSearchParams({from,to}),{cache:'no-store'})
      if(!next.ok)throw Error()
      setReport(await next.json())
    }catch{setError(t('No pudimos generar el informe. Comprueba que el rango sea de 1 a 366 días y vuelve a intentar.','Could not generate the report. Choose a range of 1 to 366 days and try again.'))}
    finally{setBusy(false)}
  }
  const missing=t('Sin datos','No data')
  const toRows=()=>sections.flatMap(group=>group.items.map(item=>[choose(group.title,en),choose(item.label,en),item.value,item.base??null,item.detail?choose(item.detail,en):'']))
  function download(){
    if(!report)return
    const cohortRows=report.community.cohorts.flatMap(group=>[
      [t('Generaciones','Generations'),group.name+' · '+t('Membresías','Memberships'),group.total,null,''],
      [t('Generaciones','Generations'),group.name+' · '+t('Activas','Active'),group.active,null,''],
      [t('Generaciones','Generations'),group.name+' · '+t('Verificadas','Verified'),group.verified,null,''],
    ])
    const csv=institutionalCsv([t('Desde UTC','From UTC'),t('Hasta UTC','To UTC'),t('Sección','Section'),t('Métrica','Metric'),t('Valor','Value'),t('Base','Base'),t('Definición','Definition')],
      [...toRows(),...cohortRows].map(row=>[report.period.from,report.period.to,...row]))
    const link=document.createElement('a'),url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}))
    link.href=url;link.download='coded-hub-'+report.period.from+'-'+report.period.to+'.csv';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000)
  }
  function print(){
    if(!report)return
    const popup=window.open('','_blank')
    if(!popup){setError(t('Habilita las ventanas emergentes para imprimir.','Allow pop-ups to print.'));return}
    popup.opener=null
    const doc=popup.document
    doc.open();doc.write('<!doctype html><html><head><meta charset="utf-8"><style>body{font:15px/1.6 system-ui,sans-serif;margin:30px;color:#241b34}h1{margin:8px 0}h2{color:#4b2b72;margin:22px 0 9px}table{width:100%;border-collapse:collapse}td,th{border-bottom:1px solid #dfd7e6;text-align:left;padding:6px;vertical-align:top}small{color:#594768}button{padding:9px 15px}@media print{button{display:none}h2{break-after:avoid}tr{break-inside:avoid}}</style></head><body></body></html>');doc.close()
    doc.documentElement.lang=en?'en':'es'
    const add=(tag:string,text:string,parent:HTMLElement=doc.body)=>{const element=doc.createElement(tag);element.textContent=text;parent.append(element);return element}
    add('small','CODED Stars Hub')
    add('h1',t('Informe por período','Period report'))
    add('p',report.period.from+' — '+report.period.to+' (UTC)')
    add('p',caveat)
    for(const group of sections){
      add('h2',choose(group.title,en))
      const table=doc.createElement('table');doc.body.append(table)
      for(const item of group.items){const row=doc.createElement('tr');table.append(row);add('td',choose(item.label,en),row);add('td',item.value===null?missing:String(item.value),row);add('td',item.base===undefined?'':' / '+String(item.base),row);if(item.detail)add('td',choose(item.detail,en),row)}
    }
    if(report.community.cohorts.length){add('h2',t('Desglose de generaciones','Generation breakdown'));for(const group of report.community.cohorts)add('p',group.name+' · '+group.total+' · '+t('Activas','Active')+' '+group.active+' · '+t('Verificadas','Verified')+' '+group.verified)}
    const button=add('button',t('Imprimir o guardar PDF','Print or save PDF'));button.addEventListener('click',()=>popup.print())
  }
  return <div className="institutional-report">
    <div className="institutional-heading"><BarChart3 size={25} aria-hidden="true"/><div><h2>{t('Informe por período','Period report')}</h2><p>{t('Consulta operaciones y comunidad con base en los registros del Hub.','Review operations and community based on Hub records.')}</p></div></div>
    <form className="institutional-period" onSubmit={load}>
      <label>{t('Desde (UTC)','From (UTC)')}<input type="date" value={from} required onChange={e=>setFrom(e.target.value)}/></label>
      <label>{t('Hasta (UTC)','To (UTC)')}<input type="date" value={to} required onChange={e=>setTo(e.target.value)}/></label>
      <button className="primary" disabled={busy}><CalendarDays size={17} aria-hidden="true"/>{busy?t('Generando…','Generating…'):t('Generar informe','Generate report')}</button>
    </form>
    {error&&<p role="alert" className="error">{error}</p>}
    {report&&<>
      <div className="institutional-export"><p>{report.period.from} — {report.period.to} · UTC</p><button className="secondary-button" onClick={download}><Download size={17} aria-hidden="true"/>CSV</button><button className="secondary-button" onClick={print}><Printer size={17} aria-hidden="true"/> {t('Imprimir / PDF','Print / PDF')}</button></div>
      <p className="institutional-note">{caveat}</p>
      <Coverage j={report.jdp} en={en}/>
      <div className="institutional-grid">{sections.map((group,index)=><section className="institutional-section" key={index}><h3>{choose(group.title,en)}</h3>
        <dl>{group.items.map((item,i)=><div className="institutional-metric" key={i}><dt>{choose(item.label,en)}{item.detail&&<small>{choose(item.detail,en)}</small>}</dt><dd>{item.value===null?missing:item.value}{item.base!==undefined&&<small>{' / '+item.base}</small>}</dd></div>)}</dl>
      </section>)}</div>
      {!!report.community.cohorts.length&&<section className="institutional-section"><h3>{t('Participación por generación','Participation by generation')}</h3><div className="institutional-cohorts">{report.community.cohorts.map((cohort,index)=><div key={index}><strong>{cohort.name}</strong><span>{cohort.total} {t('membresías','memberships')} · {cohort.active} {t('activas','active')} · {cohort.verified} {t('verificadas','verified')}</span></div>)}</div></section>}
      <p className="institutional-note">{t('Fuentes: reuniones, solicitudes, reportes, avisos de asignación, talleres, generaciones, oportunidades, entradas compartidas verificadas, proyectos, recursos y encuestas. Se omiten desgloses de generaciones con menos de cinco membresías.','Sources: meetings, applications, reports, assignment notices, workshops, generations, opportunities, verified shared entries, projects, resources and surveys. Cohorts with fewer than five members are not broken down.')}</p>
    </>}
  </div>
}

function Coverage({j,en}:{j:Report['jdp'];en:boolean}){
 const [view,setView]=useState(0)
 const options=en?['Coverage','Attendance','Speaking slots']:['Cobertura','Asistencia','Turnos']
 const rows=[
  [j.confirmations,j.planned-j.cancelled,en?'JDPs with a confirmed Star. Cancelled meetings are excluded.':'JDP con Star confirmado. Se excluyen las canceladas.'],
  [j.reportedAttending,j.closedAssigned,en?'Stars who reported joining, out of ended JDPs with an assignment.':'Asistencias reportadas por el Star sobre las JDP terminadas con asignación.'],
  [j.reportedNoTurn,j.reportedAttending,en?'Stars who joined but were not invited to speak, out of reported attendances.':'Stars que entraron sin recibir turno, sobre las asistencias reportadas.']
 ] as const
 const [count,total,explanation]=rows[view]
 return <section className="period-breakdown" aria-label={en?'Meeting indicators':'Indicadores de reuniones'}>
  <div>{options.map((s,i)=><button key={s} type="button" aria-pressed={view===i} onClick={()=>setView(i)}>{s}</button>)}</div>
  <div aria-live="polite" aria-atomic="true">
   <b>{total?count+' / '+total:en?'No eligible meetings':'Sin casos para calcular'}</b>
   {total>0&&<progress max={total} value={count} aria-label={options[view]}/>}
   <p>{explanation}</p>
   <small>{view===0?(en?'Cancelled':'Canceladas')+' · '+j.cancelled:(en?'Missing Star reports':'Informes de Stars pendientes')+' · '+j.missingStarReports}</small>
  </div>
 </section>
}
