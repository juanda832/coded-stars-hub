import type { Meeting } from './types'

/**
 * Keep the dedicated meeting link private even if staff accidentally paste the
 * same URL into public display fields. This is a defensive projection; stored
 * content and legitimate, unrelated resource links are unchanged.
 */
export function withoutAccessLink(text: string, link?: string): string {
  if (!link) return text
  return text.split(link).join('[…]')
}

export function meetingForViewer(meeting: Meeting, entitled: boolean): Meeting {
  if (entitled) return meeting
  const { joinUrl, ...visible } = meeting
  if (!joinUrl) return visible
  const safe = (text?: string) => text === undefined ? undefined : withoutAccessLink(text, joinUrl)
  return {
    ...visible,
    title: withoutAccessLink(visible.title, joinUrl),
    schoolName: safe(visible.schoolName),
    program: withoutAccessLink(visible.program, joinUrl),
    description: withoutAccessLink(visible.description, joinUrl),
    hostNote: safe(visible.hostNote),
    takeaway: safe(visible.takeaway),
    agenda: visible.agenda?.map(text => withoutAccessLink(text, joinUrl)),
  }
}
