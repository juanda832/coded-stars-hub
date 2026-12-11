import type { PublicationVideo, VideoPublication } from './audiovisual.ts'
export type Role = 'star' | 'host' | 'admin'
export type MeetingStatus = 'scheduled' | 'live' | 'completed' | 'cancelled'
export type Meeting = { editVersion?:number; calendarRevision?:number; updatedAt?:string; id:string; title:string; schoolName?:string; sourceTimeZone?:string; program:string; language:''|'Español'|'English'|'Português'; startsAt:string; duration:number|null; host:string; hostId:string; capacity:1; status:MeetingStatus; description:string; color:string; takeaway?:string; agenda?:string[]; hostNote?:string; joinUrl?:string }
export type ApplicationStatus = 'pending'|'confirmed'|'not_selected'|'withdrawn'
export type Registration = { id:string; meetingId:string; userId:string; status:ApplicationStatus; requestedAt:string; updatedAt:string }
export type Feedback = { meetingId:string; userId:string; rating:number; comment:string }
export type User = { reviewer?:{id:string;name:string}; id:string; name:string; email:string; role:Role; roles?:Role[]; initials:string }
export type ManagedAccount = User & { access:'active'|'paused'; provisioning:'pending'|'ready'; createdAt:string; lastSeenAt?:string; version:number }
export type BetaContribution = {id:string;kind:'error'|'suggestion'|'idea';title:string;detail:string;section:string;authorId:string;authorName:string;authorRole:Role;status:'new'|'reviewing'|'resolved';createdAt:string;version:number}
export type AccountPolicy = { personal:boolean; allowReal:boolean }
export type SelfProfile = { languages:string[]; programs:string[]; availability:string; experience:string }
export type Publication = { id:string; title:string; body:string; audience:'all'|'star'|'host'; status:'draft'|'published'|'archived'; authorId:string; authorName:string; updatedByName:string; createdAt:string; updatedAt:string; version:number; video?:PublicationVideo }
export type StarProfile = { userId:string; name:string; initials:string; languages:string[]; programs:string[]; availability:string; experience:string; history:{ meetingId?:string;title:string;date:string;outcome:string }[]; internalNotes:string }
export type MeetingQuestion = { id:string; meetingId:string; userId:string; text:string; createdAt:string; reply?:string; repliedAt?:string; replyAuthor?:string }
export const participationOptions = ['Un horario que me funcione','Enterarme con más tiempo','Temas que me interesen','Saber cómo será la reunión'] as const
export type ParticipationAnswer = { userId:string; answer:string }
export type HubNotification = { id:string; userId:string; meetingId:string; title:string; body:string; createdAt:string; readAt?:string }
export type MeetingHandoff = {id:string;schoolName:string;program:string;startsAt:string;joinUrl:string;hostId:string;hostName:string;createdAt:string;meetingId?:string}
export type PresentationOutcome = 'incident' | 'success'
export type PresentationCase = {
  id: string
  outcome: PresentationOutcome
  schoolName: string
  date: string
  time: string
  handoffId?: string
  meetingId?: string
}
export type HubData = { presentationCases?: PresentationCase[]; meetingHandoffs?:MeetingHandoff[]; user:User; workspace?:'team'|'review'|'beta'; betaContributions?:BetaContribution[]; accounts?:ManagedAccount[]; accountPolicy?:AccountPolicy; profile?:SelfProfile; hosts:Pick<User,'id'|'name'>[]; team:User[]; publications:Publication[]; videoPublications?:VideoPublication[]; meetings:Meeting[]; registrations:Registration[]; feedback:Feedback[]; reports:MeetingReport[]; reportReviews:ReportReview[]; questions:MeetingQuestion[]; participationAnswer?:string; participationSummary:{answer:string;count:number}[]; registrationCounts:Record<string,number>; confirmedCounts:Record<string,number>; candidates:StarProfile[]; assignedStars:Pick<StarProfile,'userId'|'name'|'initials'|'languages'|'programs'>[]; criteria:Record<string,string>; notifications:HubNotification[]; stats:{meetings:number;registrations:number;feedback:number;confirmed:number} }
export type ReportAnswer = 'yes'|'no'|'unknown'|'not_applicable'
export type ReportIssue = 'connection'|'no_turn'|'no_families'|'host_absent'|'cancelled'|'other'
export type MeetingReport = { id:string;meetingId:string;userId:string;role:'star'|'host';meetingHeld:ReportAnswer;starJoined:ReportAnswer;wasInvited:ReportAnswer;testimony:ReportAnswer;families:ReportAnswer;issues:ReportIssue[];comment:string;createdAt:string }
export type ReportReview = { meetingId:string;note:string;reviewedBy:string;reviewedAt:string;reportIds:string[] }
