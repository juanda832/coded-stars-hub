import type { HubData, User, MeetingReport, StarProfile } from './types';
import { snapshot, notifications, criteria, starProfiles, visiblePublications } from './store';
import { directoryUsers, managedAccounts, accountView, assertAccountAccess } from './user-directory';
import { accountPolicy } from './accounts-store';
import { presentationCasesFor } from './presentation-case';
import { meetingHandoffsFor } from './meeting-handoffs';
import { betaContributions } from './beta-review';
import {teamWorkspaceEnabled} from './workspace-mode';
import { participationOptions } from './types';
import { isActiveMeeting } from './meeting-utils';
import { reportAvailable, reportConflicts, reportSummary } from './reports';
import { spanishCopy, spanishMeeting } from './spanish-copy';
import { meetingForViewer, withoutAccessLink } from './meeting-visibility';
// Shared visibility boundary for the app and its local assistant.
export async function hubDataFor(user: User): Promise<HubData> {
    await assertAccountAccess(user);
    // Load the directory's account collection once within the same snapshot.
    const accounts = await managedAccounts();
    const users = await directoryUsers(false, accounts);
    const profiles = await starProfiles(await directoryUsers(true, accounts));
    const ownProfile = profiles.find(p => p.userId === user.id);
    const store = await snapshot(), visible = user.role === 'host' ? store.meetings.filter(m => m.hostId === user.id) : store.meetings;
    const visibleIds=new Set(visible.map(meeting=>meeting.id));
    const canSee = (item: {
        meetingId: string;
        userId: string;
    }) => user.role === 'star' ? item.userId === user.id : visibleIds.has(item.meetingId);
    const registrations = store.registrations.filter(r => canSee(r) && (user.role !== 'host' || r.status === 'confirmed'));
    const assignedMeetingIds = new Set(registrations.filter(r => r.status === 'confirmed').map(r => r.meetingId));
    const hasMeetingAccess=(meeting:typeof visible[number])=>user.role!=='star'||(assignedMeetingIds.has(meeting.id)&&isActiveMeeting(meeting));
    const privateLinks=new Map(visible.filter(meeting=>!hasMeetingAccess(meeting)&&meeting.joinUrl).map(meeting=>[meeting.id,meeting.joinUrl!]));
    const meetings = visible.map(meeting => spanishMeeting(meetingForViewer(meeting,hasMeetingAccess(meeting))));
    const registrationCounts: Record<string, number> = Object.fromEntries(visible.map(meeting => [meeting.id, 0]));
    const confirmedCounts = {...registrationCounts};
    for (const registration of store.registrations) {
        if (!Object.hasOwn(registrationCounts, registration.meetingId) || registration.status === 'withdrawn') continue;
        registrationCounts[registration.meetingId]++;
        if (registration.status === 'confirmed') confirmedCounts[registration.meetingId]++;
    }
    // Index once rather than scanning every meeting and its complete
    // registration/report history again for each candidate.
    const histories=new Map<string,StarProfile['history']>();
    if(user.role==='admin'){
      const reportsByMeeting=new Map<string,MeetingReport[]>();
      const confirmedByMeeting=new Map<string,Set<string>>();
      for(const report of store.reports){
        let group=reportsByMeeting.get(report.meetingId);if(!group)reportsByMeeting.set(report.meetingId,group=[]);
        group.push(report);
      }
      for(const registration of store.registrations){
        if(registration.status!=='confirmed')continue;
        let group=confirmedByMeeting.get(registration.meetingId);if(!group)confirmedByMeeting.set(registration.meetingId,group=new Set());
        group.add(registration.userId);
      }
      for(const meeting of store.meetings){
        const reports=reportsByMeeting.get(meeting.id),assigned=confirmedByMeeting.get(meeting.id);
        if(!reports||!assigned||!reportAvailable(meeting))continue;
        const conflict=reportConflicts(reports).length>0;
        const host=reports.find(report=>report.role==='host');
        for(const id of assigned){
          const own=reports.find(report=>report.userId===id),source=own||host;
          let history=histories.get(id);if(!history)histories.set(id,history=[]);
          history.push({meetingId:meeting.id,title:meeting.title,date:meeting.startsAt.slice(0,10),outcome:conflict?'Versiones diferentes: coordinación debe contrastarlas':source?reportSummary(source)+(own?' · Según el Star':' · Según el anfitrión'):'Sin información'});
        }
      }
    }
    const candidateProfiles=user.role==='admin'?profiles.map(profile=>{
      const history=histories.get(profile.userId)??[],reportedIds=new Set(history.map(item=>item.meetingId));
      return {...profile,history:[...history,...profile.history.filter(item=>!reportedIds.has(item.meetingId))].sort((a,b)=>b.date.localeCompare(a.date))};
    }):[];
    const assignedIds = new Set(registrations.filter(r => r.status === 'confirmed').map(r => r.userId));
    const reports=store.reports.filter(report=>user.role==='admin'||report.userId===user.id);
    const ownFeedback=store.feedback.filter(item=>user.role==='admin'||item.userId===user.id);
    const notices=(await notifications(user.id)).map(item=>{
      const link=privateLinks.get(item.meetingId);
      const projected=link?{...item,title:withoutAccessLink(item.title,link),body:withoutAccessLink(item.body,link)}:item;
      return /^m[1-5]$/.test(item.meetingId)?{...projected,title:spanishCopy(projected.title),body:spanishCopy(projected.body)}:projected;
    });
    return {
        user, ...(user.reviewer?{presentationCases:await presentationCasesFor(user)}:{}), ...(user.role==='star'?{}:{meetingHandoffs:await meetingHandoffsFor(user)}), workspace:user.reviewer?'review':teamWorkspaceEnabled()?'team':'beta', betaContributions:await betaContributions(user), ...(user.role==='admin'?{accounts:accounts.map(accountView),accountPolicy:accountPolicy()}:{}), profile: user.role === 'star' && ownProfile ? { languages: ownProfile.languages, programs: ownProfile.programs, availability: ownProfile.availability, experience: ownProfile.experience } : undefined, hosts: user.role === 'admin' ? users.filter(u => u.role === 'host').map(({ id, name }) => ({ id, name })) : [], team: user.role === 'admin' ? users : [], ...await visiblePublications(user), meetings, registrations, feedback: ownFeedback, reports, reportReviews: user.role === 'admin' ? store.reportReviews : [], questions: store.questions.filter(canSee),
        registrationCounts, confirmedCounts,
        candidates: candidateProfiles, assignedStars: user.role === 'star' ? [] : profiles.filter(p => assignedIds.has(p.userId)).map(({ userId, name, initials, languages, programs }) => ({ userId, name, initials, languages, programs })),
        criteria: user.role === 'admin' ? await criteria() : {}, notifications: notices,
        participationAnswer: store.participation.find(p => p.userId === user.id)?.answer,
        participationSummary: user.role === 'admin' ? participationOptions.map(answer => ({ answer, count: store.participation.filter(p => p.answer === answer).length })) : [],
        stats: { meetings: visible.length, registrations: registrations.filter(r => r.status !== 'withdrawn').length, confirmed: registrations.filter(r => r.status === 'confirmed').length, feedback: reports.length },
    };
}
