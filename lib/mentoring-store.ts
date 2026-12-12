import 'server-only'
import { randomUUID } from 'node:crypto'
import { currentDatabaseScope } from './database'
import { requirePersonalAccess } from './auth-mode'
import { mentorDraft, mentorText, mentoringEvaluation, mentoringOverlap, mentoringSchedule, type Mentor, type MentoringRequest, type MentoringView } from './mentoring'
import { records, saveRecord } from './store'
import { WorkflowError } from './workflow-error'
import { exampleWorkspace, teamWorkspaceEnabled } from './workspace-mode'
import { users as fictionalUsers } from './demo-users'
import type { User } from './types'

const mentorsCollection = 'academy_fictional_mentors'
const requestsCollection = 'academy_mentoring_demo_requests'

// Never use a shared production/team workspace. A hosted review is permitted only
// inside Clerk's isolated evaluator scope. Local public demo data must be explicit.
function demoScopeEnabled() {
  if (process.env.CODED_ALLOW_REAL_ACCOUNTS === 'true' || teamWorkspaceEnabled()) return false
  const scope = currentDatabaseScope()
  return Boolean(scope?.startsWith('coded_hub_review_')) ||
    ((!scope || scope === 'default') && !process.env.DATABASE_URL && process.env.VERCEL !== '1' && !requirePersonalAccess() && exampleWorkspace(undefined))
}
function demoAllowed(actor: User) {
  if (!demoScopeEnabled() || actor.role !== 'admin' && actor.role !== 'star') return false
  // Review sessions act as known fictitious personas. Production accounts are not
  // allowed to provide personal data via this module.
  const inReview = Boolean(currentDatabaseScope()?.startsWith('coded_hub_review_'))
  if (inReview && !actor.reviewer) return false
  return Boolean(inReview && actor.role === 'admin') || fictionalUsers.some(user => user.id === actor.id && user.role === actor.role)
}

export async function mentoringFor(actor: User): Promise<MentoringView> {
  if (!demoAllowed(actor)) return {enabled:false,mentors:[],requests:[]}
  const requests = (await records<MentoringRequest>(requestsCollection)).filter(row => actor.role === 'admin' || actor.id === row.starId)
  const mentors = (await records<Mentor>(mentorsCollection)).filter(row => actor.role === 'admin' || row.status === 'active' || requests.some(request => request.mentorId === row.id))
  return {enabled:true, mentors, requests: requests.map(({starId,...row}) => ({
    ...row, ...(actor.role === 'admin' ? {starName: fictionalUsers.find(user => user.id === starId)?.name ?? '—'} : {})
  })).sort((a,b) => b.updatedAt.localeCompare(a.updatedAt))}
}

export async function changeMentoring(actor: User, input: Record<string,unknown>) {
  if (!demoAllowed(actor)) throw new WorkflowError('mentor_demo_only',403)
  const mentors = await records<Mentor>(mentorsCollection)
  const requests = await records<MentoringRequest>(requestsCollection)
  const now = new Date().toISOString()
  if (input.action === 'mentor-save' || input.action === 'mentor-archive') {
    if (actor.role !== 'admin') throw new WorkflowError('mentor_forbidden',403)
    const mentor = mentors.find(row => row.id === input.id)
    if (mentor) {
      if (mentor.version !== input.version || mentor.status !== 'active') throw new WorkflowError('mentor_conflict',409)
      if (input.action === 'mentor-archive') {
        if (requests.some(row => row.mentorId === mentor.id && (row.status === 'requested' || row.status === 'confirmed'))) throw new WorkflowError('mentor_pending',409)
        await saveRecord(mentorsCollection,mentor.id,{...mentor,status:'archived',version:mentor.version+1})
      } else await saveRecord(mentorsCollection,mentor.id,{...mentor,...mentorDraft(input),version:mentor.version+1})
      return
    }
    if (input.action !== 'mentor-save' || input.version !== 0 || input.id !== undefined && input.id !== null) throw new WorkflowError('mentor_unavailable',404)
    if (mentors.length >= 100) throw new WorkflowError('mentor_limit',409)
    const id = randomUUID()
    const data: Mentor = {id,version:1,number:Math.max(0,...mentors.map(row=>row.number))+1,status:'active',...mentorDraft(input)}
    await saveRecord(mentorsCollection,id,data)
    return
  }
  if (input.action === 'request') {
    if (actor.role !== 'star') throw new WorkflowError('mentor_forbidden',403)
    const mentor = mentors.find(row => row.id === input.mentorId && row.status === 'active')
    if (!mentor) throw new WorkflowError('mentor_unavailable',404)
    if (requests.some(row => row.mentorId === mentor.id && row.starId === actor.id && ['requested','confirmed'].includes(row.status))) throw new WorkflowError('mentor_pending',409)
    if (requests.length >= 1000) throw new WorkflowError('mentor_limit',409)
    const id = randomUUID()
    const request: MentoringRequest = {id,version:1,mentorId:mentor.id,starId:actor.id,objective:mentorText(input.objective,3,280),status:'requested',createdAt:now,updatedAt:now}
    await saveRecord(requestsCollection,id,request)
    return
  }
  const request = requests.find(row => row.id === input.id && (actor.role === 'admin' || actor.id === row.starId))
  if (!request) throw new WorkflowError('mentor_unavailable',404)
  if (request.version !== input.version) throw new WorkflowError('mentor_conflict',409)
  let next: MentoringRequest = {...request,version:request.version+1,updatedAt:now}
  if (actor.role === 'admin') {
    if ((input.action === 'confirm' && request.status === 'requested') || (input.action === 'reschedule' && request.status === 'confirmed')) {
      if (!mentors.some(row => row.id === request.mentorId && row.status === 'active')) throw new WorkflowError('mentor_unavailable',409)
      const schedule = mentoringSchedule(input)
      if (mentoringOverlap(request,schedule,requests)) throw new WorkflowError('mentor_overlap',409)
      next = {...next,...schedule,status:'confirmed'}
    } else if (input.action === 'decline' && request.status === 'requested') next.status = 'declined'
    else if (input.action === 'cancel' && request.status === 'confirmed') next.status = 'cancelled'
    else if (input.action === 'complete' && request.status === 'confirmed') next = {...next,status:'completed',result:mentorText(input.result,3,400)}
    else throw new WorkflowError('mentor_conflict',409)
  } else {
    if (input.action === 'withdraw' && ['confirmed','requested'].includes(request.status)) next.status = 'withdrawn'
    else if (input.action === 'evaluate' && request.status === 'completed' && !request.evaluation) next.evaluation = mentoringEvaluation(input)
    else throw new WorkflowError('mentor_conflict',409)
  }
  await saveRecord(requestsCollection,request.id,next)
}

/** Only isolated fictitious scope contributes to reports. No student or mentor identity is returned. */
export async function mentoringReport(fromISO: string, toISO: string) {
  const counts = {mentors:0,requests:0,confirmed:0,completed:0,evaluations:0}
  if (!demoScopeEnabled()) return counts
  counts.mentors = (await records<Mentor>(mentorsCollection)).filter(row=>row.status==='active').length
  const requests = (await records<MentoringRequest>(requestsCollection)).filter(row=>row.createdAt>=fromISO && row.createdAt<toISO)
  counts.requests = requests.length
  counts.confirmed = requests.filter(row=>row.status==='confirmed').length
  counts.completed = requests.filter(row=>row.status==='completed').length
  counts.evaluations = requests.filter(row=>Boolean(row.evaluation)).length
  return counts
}
