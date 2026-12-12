import { WorkflowError } from './workflow-error.ts'
import { opportunityLink } from './opportunities.ts'

export const projectCategories=['ai','computerScience','robotics','engineering','sustainability','research','entrepreneurship','web','education','steam'] as const
export const projectStatuses=['draft','open','active','completed','cancelled','archived'] as const
export const workStatuses=['todo','doing','done'] as const
export type ProjectStatus=typeof projectStatuses[number]
export type WorkStatus=typeof workStatuses[number]
const projectTransitions:Record<ProjectStatus,readonly ProjectStatus[]>={
 draft:['draft','open','cancelled','archived'],open:['open','active','completed','cancelled','archived'],active:['active','completed','cancelled','archived'],completed:['completed','archived'],cancelled:['cancelled','archived'],archived:['archived'],
}
export function allowedProjectStatuses(status?:ProjectStatus):readonly ProjectStatus[]{return status?projectTransitions[status]:['draft','open']}
export function canTransitionProject(from:ProjectStatus|undefined,to:ProjectStatus){return allowedProjectStatuses(from).includes(to)}
export type ProjectFields={
 title:string; englishTitle:string; objective:string; englishObjective:string; description:string; englishDescription:string
 category:typeof projectCategories[number]; skills:string; englishSkills:string; ownerId:string
 startDate:string; dueDate:string; status:ProjectStatus
}
export type ProjectInterest={memberId:string; status:'pending'|'accepted'|'declined'|'withdrawn'; createdAt:string; updatedAt:string}
export type ProjectMember={memberId:string; role:string; joinedAt:string}
export type ProjectMilestone={id:string; title:string; dueDate:string; status:WorkStatus}
export type ProjectTask={id:string; title:string; description:string; dueDate:string; milestoneId:string; memberId:string; status:WorkStatus}
export type ProjectResource={id:string; title:string; link:string}
export type ProjectDelivery={id:string; taskId:string; memberId:string; note:string; link:string; status:'submitted'|'reviewed'; updatedAt:string}
export type CollaborativeProject=ProjectFields&{
 id:string; version:number; createdAt:string; updatedAt:string; completedAt?:string
 interests:ProjectInterest[]; members:ProjectMember[]; milestones:ProjectMilestone[]; tasks:ProjectTask[]; resources:ProjectResource[]; deliveries:ProjectDelivery[]
}
export type ProjectWorkspace={
 myRole:string; members:{number:number;role:string;self:boolean}[]; milestones:ProjectMilestone[]
 tasks:(Omit<ProjectTask,'memberId'>&{assigneeNumber:number;assignedToMe:boolean})[]
 resources:ProjectResource[]; myDeliveries:Omit<ProjectDelivery,'memberId'>[]
}
export type ProjectView=Omit<ProjectFields,'ownerId'>&{
 id:string; version:number; myInterest?:ProjectInterest['status']; joined:boolean; workspace?:ProjectWorkspace; managed?:CollaborativeProject
}
export const projectCollection='collaborative_projects'
export function projectError(code:string,status=400):never{throw new WorkflowError(code,status)}
export function projectText(input:unknown,max:number,min=0){
 if(input==null && !min)return ''
 if(typeof input!=='string'||input.length>max||/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(input))return projectError('invalid')
 const value=input.trim()
 if(value.length<min)return projectError('invalid')
 return value
}
export function projectSharedText(input:unknown,max:number,min=0){
 const value=projectText(input,max,min)
 // Shared project text is thematic; do not include student contact information or invitations.
 if(/[\w.+-]+@[\w.-]+\.[a-z]{2,}/i.test(value)||/(?:^|\s)\+?\d[\d\s().-]{7,}\d(?:\s|$)/.test(value)||/https?:\/\//i.test(value))return projectError('privateText')
 return value
}
export function projectChoice<T extends string>(input:unknown,choices:readonly T[]):T{return choices.find(item=>item===input)??projectError('invalid')}
export function projectDate(input:unknown,required=false){
 const value=projectText(input,10,required?10:0)
 if(!value)return ''
 const date=new Date(value+'T00:00:00Z')
 if(!/^\d{4}-\d{2}-\d{2}$/.test(value)||!Number.isFinite(+date)||date.toISOString().slice(0,10)!==value)return projectError('invalidDate')
 return value
}
export function projectLink(input:unknown,required=false){
 const value=projectText(input,1200,required?8:0)
 return opportunityLink(value)
}
export function normalizeProject(input:Record<string,unknown>){
 const status=projectChoice(input.status,projectStatuses)
 const published=['open','active','completed'].includes(status)
 const fields:ProjectFields={
 title:projectSharedText(input.title,140,3),englishTitle:projectSharedText(input.englishTitle,140),
 objective:projectSharedText(input.objective,500,published?8:0),englishObjective:projectSharedText(input.englishObjective,500),
 description:projectSharedText(input.description,1400,published?12:0),englishDescription:projectSharedText(input.englishDescription,1400),
 category:projectChoice(input.category,projectCategories),skills:projectSharedText(input.skills,400),englishSkills:projectSharedText(input.englishSkills,400),
 ownerId:projectText(input.ownerId,140,1),startDate:projectDate(input.startDate,published),dueDate:projectDate(input.dueDate,published),status,
 }
 if(fields.startDate&&fields.dueDate&&fields.startDate>fields.dueDate)return projectError('invalidDate')
 return fields
}
export function isProjectVisible(status:ProjectStatus){return ['open','active','completed'].includes(status)}
export function canExpressInterest(status:ProjectStatus){return status==='open'||status==='active'}
export function projectView(project:CollaborativeProject, userId:string, role:'admin'|'star'|'host'):ProjectView|undefined{
 if(role!=='admin'&&!isProjectVisible(project.status)) return undefined
 const {id,version,title,englishTitle,objective,englishObjective,description,englishDescription,category,skills,englishSkills,startDate,dueDate,status}=project
 const member=role==='star'?project.members.find(item=>item.memberId===userId):undefined
 const interest=role==='star'?project.interests.find(item=>item.memberId===userId):undefined
 const out:ProjectView={id,version,title,englishTitle,objective,englishObjective,description,englishDescription,category,skills,englishSkills,startDate,dueDate,status,joined:!!member,...(interest?{myInterest:interest.status}:{})}
 if(role==='admin')return {...out,managed:project}
 if(member){
  const number=(memberId:string)=>{const index=project.members.findIndex(item=>item.memberId===memberId);return index===-1?0:index+1}
  out.workspace={
   myRole:member.role,members:project.members.map((entry,index)=>({number:index+1,role:entry.role,self:entry.memberId===userId})),
   milestones:project.milestones,
   tasks:project.tasks.map(({memberId,...entry})=>({...entry,assigneeNumber:number(memberId),assignedToMe:memberId===userId})),
   resources:project.resources,
   myDeliveries:project.deliveries.filter(item=>item.memberId===userId).map(({memberId:_id,...item})=>item),
  }
 }
 return out
}
export function orderedProjects(items:ProjectView[]){
 const weights:Record<ProjectStatus,number>={active:0,open:1,completed:2,draft:3,cancelled:4,archived:5}
 return [...items].sort((a,b)=>weights[a.status]-weights[b.status]||a.dueDate.localeCompare(b.dueDate)||a.title.localeCompare(b.title))
}
