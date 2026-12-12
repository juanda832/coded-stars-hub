import 'server-only'
import { query } from './database'
import { withHubStore } from './review-session'
import { records, registrations } from './store'
import { assertAccountAccess } from './user-directory'
import { WorkflowError } from './workflow-error'
import type { User, Meeting, MeetingReport, BetaContribution } from './types'
import type { Opportunity } from './opportunities'
import { activityReport } from './activities-store'
import { generationReport } from './generations-store'
import { resourceMetrics } from './resources-store'
import { projectMetrics } from './projects-store'
import { surveyReport } from './surveys-store'
import { mentoringReport } from './mentoring-store'
import { inPeriod, summarizeJdp, pilotMeasures, type ReportPeriod } from './institutional-report'

export async function institutionalReport(user: User, period: ReportPeriod) {
  if (user.role!=='admin') throw new WorkflowError('Sin permiso.',403)
  return withHubStore(user,async()=>{
    await assertAccountAccess(user)
    const {start,end}=period
    const [meetings,applications,reports,assignmentEvents,activities,generations,resources,projects,surveys,mentoring,opportunities,portfolioReviews,feedbackContributions]=await Promise.all([
      records<Meeting>('meetings'),
      registrations(),
      records<MeetingReport>('reports'),
      query('SELECT meeting_id AS "meetingId",COUNT(*) AS total FROM notifications WHERE title=? GROUP BY meeting_id','Star asignado a tu reunión'),
      activityReport(start,end),
      generationReport(start,end),
      resourceMetrics(start,end),
      projectMetrics(start,end),
      surveyReport(start,end),
      mentoringReport(start,end),
      records<Opportunity>('opportunities'),
      records<{state:string;updatedAt:string}>('star_portfolio_review'),
      records<Pick<BetaContribution,'kind'|'createdAt'>>('beta_contributions'),
    ])
    const assignments=Object.fromEntries(assignmentEvents.map(row=>[String(row.meetingId),Number(row.total)]))
    const total=(field:keyof (typeof activities)[number],rows=activities)=>rows.reduce((n,item)=>n+Number(item[field]??0),0)
    const heldActivities=activities.filter(item=>item.status==='completed')
    const groups = [...new Set(activities.map(a=>a.category))].map(category=>({
      category,
      requests:activities.filter(item=>item.category===category).reduce((n,a)=>n+a.requests,0)
    }))
    const jdp=summarizeJdp(meetings,applications,reports,assignments,period)
    const pilot=pilotMeasures(jdp,total('attended',heldActivities),projects.participants,feedbackContributions.filter(item=>item.kind==='error'&&inPeriod(item.createdAt,period)).length)
    return {
      period,
      generatedAt:new Date().toISOString(),
      jdp,pilot,
      activities:{scheduled:activities.length, completed:heldActivities.length, cancelled:activities.filter(a=>a.status==='cancelled').length,
        applications:total('requests'),confirmed:total('confirmed'),attended:total('attended',heldActivities),absent:total('absent',heldActivities),
        unrecorded:total('unrecorded',heldActivities),evaluations:total('evaluationCount',heldActivities),
        averageEvaluation:total('evaluationCount',heldActivities)>=3?Math.round(10*total('ratingSum',heldActivities)/total('evaluationCount',heldActivities))/10:null,attendanceBase:total('confirmed',heldActivities),categories:groups},
      community:{
        generations:generations.length,joined:generations.reduce((n,a)=>n+a.joined,0),
        verifiedMemberships:generations.reduce((n,a)=>n+a.verified,0),
        cohorts:generations.filter(group=>group.total>=5).map(group=>({name:group.title,total:group.total,active:group.active,verified:group.verified})),
        suppressedCohorts:generations.filter(group=>group.total<5).length,
        opportunities:opportunities.filter(item=>item.review&&inPeriod(item.review.approvedAt,period)).length,
        verifiedEntries:portfolioReviews.filter(item=>item.state==='verified'&&inPeriod(item.updatedAt,period)).length,
      },
      resources,projects,surveys,mentoring
    }
  })
}

export type InstitutionalReportData=Awaited<ReturnType<typeof institutionalReport>>
