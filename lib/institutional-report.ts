import type { Registration, Meeting, MeetingReport } from './types.ts'
import { WorkflowError } from './workflow-error.ts'

export const maxReportDays = 366
export type ReportPeriod = { from: string; to: string; start: string; end: string }
export type ReportMetric = { value: number | null; base?: number }
export type JdpReport = ReturnType<typeof summarizeJdp>

export function reportPeriod(from: string | null, to: string | null): ReportPeriod {
  const valid = (date: string | null): date is string => !!date && /^20\d\d-\d\d-\d\d$/.test(date) &&
    Number.isFinite(Date.parse(date+'T00:00:00Z')) && new Date(date+'T00:00:00Z').toISOString().slice(0,10)===date
  if (!valid(from)||!valid(to)) throw new WorkflowError('Selecciona un período válido.')
  const start = from+'T00:00:00.000Z', end = new Date(Date.parse(to+'T00:00:00Z')+86400000).toISOString()
  const days=(Date.parse(end)-Date.parse(start))/86400000
  if(days<=0||days>maxReportDays) throw new WorkflowError('El informe admite entre 1 y 366 días.')
  return {from,to,start,end}
}
export function inPeriod(value: string, period: Pick<ReportPeriod,'start'|'end'>) {
  const time=Date.parse(value)
  return Number.isFinite(time)&&time>=Date.parse(period.start)&&time<Date.parse(period.end)
}

export function summarizeJdp(meetings: Meeting[], registrations: Registration[], reports: MeetingReport[], assignmentNotices: Record<string, number>, period: ReportPeriod, now=Date.now()) {
  const cohort=meetings.filter(m=>inPeriod(m.startsAt,period))
  const ids=new Set(cohort.map(m=>m.id))
  const applications=registrations.filter(r=>ids.has(r.meetingId))
  // Cancelled meetings retain their applications for history, but cannot be covered.
  const eligible=new Set(cohort.filter(m=>m.status!=='cancelled').map(m=>m.id))
  const assigned=applications.filter(r=>r.status==='confirmed'&&eligible.has(r.meetingId))
  const assignedIds=new Set(assigned.map(r=>r.meetingId))
  const closed=cohort.filter(m=>m.status==='completed')
  const finished=cohort.filter(m=>m.status==='completed'||(m.status!=='cancelled'&&Date.parse(m.startsAt)+(m.duration??Infinity)*60000<=now))
  const finishedIds=new Set(finished.map(m=>m.id))
  const expected=finished.filter(m=>assignedIds.has(m.id))
  const hostByMeeting=new Map(finished.map(m=>[m.id,m.hostId]))
  const closedAssigned=new Map(assigned.filter(r=>finishedIds.has(r.meetingId)).map(r=>[r.meetingId,r.userId]))
  const latest=(rows:MeetingReport[])=>{
    const map=new Map<string,MeetingReport>()
    for(const r of rows){const prior=map.get(r.meetingId);if(!prior||r.createdAt>prior.createdAt)map.set(r.meetingId,r)}
    return map
  }
  const hostEvidence=latest(reports.filter(r=>r.role==='host'&&finishedIds.has(r.meetingId)&&hostByMeeting.get(r.meetingId)===r.userId))
  const starEvidence=latest(reports.filter(r=>r.role==='star'&&finishedIds.has(r.meetingId)&&closedAssigned.get(r.meetingId)===r.userId))
  const hostReports=[...hostEvidence.values()],starReports=[...starEvidence.values()]
  const incidentIds=new Set(reports.filter(r=>ids.has(r.meetingId)&&(r.issues.length>0||r.wasInvited==='no'||r.meetingHeld==='no')).map(r=>r.meetingId))
  const durations=assigned.flatMap(r=>{
    const minutes=(Date.parse(r.updatedAt)-Date.parse(r.requestedAt))/60000
    return Number.isFinite(minutes)&&minutes>=0?[minutes]:[]
  }).sort((a,b)=>a-b)
  const half=Math.floor(durations.length/2)
  const median=durations.length?(durations.length%2?durations[half]:(durations[half-1]+durations[half])/2):null
  return {
    planned:cohort.length,
    upcoming:cohort.filter(m=>!finishedIds.has(m.id)&&(m.status==='scheduled'||m.status==='live')).length,
    closed:closed.length,
    elapsedNotClosed:finished.length-closed.length,
    reportable:finished.length,
    cancelled:cohort.filter(m=>m.status==='cancelled').length,
    held:hostReports.filter(r=>r.meetingHeld==='yes').length,
    notHeld:hostReports.filter(r=>r.meetingHeld==='no').length,
    missingHeld:finished.filter(m=>!['yes','no'].includes(hostEvidence.get(m.id)?.meetingHeld??'')).length,
    applications:applications.length,
    uniqueApplicants:new Set(applications.map(r=>r.userId)).size,
    confirmations:assignedIds.size,
    reportedAttending:starReports.filter(r=>r.starJoined==='yes').length,
    reportedAbsent:starReports.filter(r=>r.starJoined==='no').length,
    reportedTestimony:starReports.filter(r=>r.testimony==='yes').length,
    reportedNoTurn:starReports.filter(r=>r.starJoined==='yes'&&r.wasInvited==='no').length,
    missingStarReports:expected.filter(m=>!starEvidence.has(m.id)).length,
    closedAssigned:expected.length,
    incidents:incidentIds.size,
    repeatedConfirmations:cohort.reduce((total,m)=>total+Math.max(0,(assignmentNotices[m.id]??0)-1),0),
    medianConfirmationMinutes:median===null?null:Math.round(median),
    timedConfirmations:durations.length,
  }
}

export function institutionalCsv(headers: string[], rows: (string|number|null)[][]) {
  const cell=(value: string|number|null)=>{
    const raw=String(value??'')
    const safe=/^[\s]*[=+\-@\t\r]/.test(raw)?"'"+raw:raw
    return '"'+safe.replaceAll('"','""')+'"'
  }
  return '\ufeff'+[headers,...rows].map(row=>row.map(cell).join(',')).join('\r\n')
}

/** Pilot measures reuse operational outcomes; no new analytics, individual tracking or inferred activity. */
export function pilotMeasures(
  jdp:Pick<JdpReport,'uniqueApplicants'|'confirmations'|'reportedTestimony'>,
  workshopAttendance:number,
  projectParticipants:number,
  reportedErrors:number,
) {
  return {
    applicants:jdp.uniqueApplicants,
    confirmations:jdp.confirmations,
    testimonies:jdp.reportedTestimony,
    workshopAttendance,
    projectParticipants,
    reportedErrors,
  }
}
