import { WorkflowError } from './workflow-error.ts'

export const opportunityCategories = ['competition', 'workshop', 'learning', 'leadership', 'mentorship', 'volunteering', 'steam', 'robotics', 'ai', 'entrepreneurship', 'international', 'academy'] as const
export const opportunityOrigins = ['official', 'external', 'proposal'] as const
export const opportunityPrograms = ['','Orlando','London','Tokyo'] as const
export const opportunityFormats = ['online', 'inPerson', 'hybrid', 'unspecified'] as const
export const opportunityLanguages = ['es', 'en', 'pt', 'multiple', 'other', 'unspecified'] as const
export const opportunityCosts = ['unknown', 'free', 'paid'] as const

export type OpportunityStatus = 'draft' | 'published' | 'closed' | 'archived'
export type OpportunityIssue = 'invalid' | 'invalidTitle' | 'invalidLink' | 'invalidDate' | 'invalidCost' | 'invalidSource' | 'verificationNeeded' |
  'expiredDeadline' | 'forbidden' | 'noSession' | 'notFound' | 'stale' | 'transitionDenied' | 'unavailable'
type OpportunityCategory = typeof opportunityCategories[number]

export type OpportunityFields = {
  title: string
  englishTitle: string
  description: string
  englishDescription: string
  organizer: string
  category: OpportunityCategory
  origin: typeof opportunityOrigins[number]
  relatedProgram: typeof opportunityPrograms[number]
  format: typeof opportunityFormats[number]
  language: typeof opportunityLanguages[number]
  cost: typeof opportunityCosts[number]
  amount: number | null
  currency: string
  deadline: string
  deadlineZone: string
  eventDate: string
  location: string
  requirements: string
  officialLink: string
  sourceLink: string
  featured: boolean
}

export type Opportunity = OpportunityFields & {
  id: string
  status: OpportunityStatus
  version: number
  createdAt: string
  updatedAt: string
  review?: { approvedAt: string; approvedBy: string }
  editor?: { verification: string; publishedBefore: boolean }
}

export function opportunityError(issue: OpportunityIssue, status = 400): never {
  throw new WorkflowError(issue, status)
}

function choice<T extends string>(value: unknown, choices: readonly T[]): T {
  const found = choices.find(option => option === value)
  return found ?? opportunityError('invalid')
}

function field(input: unknown, length: number): string {
  if (input === undefined || input === null) return ''
  if (typeof input !== 'string' || input.length > length || /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(input)) return opportunityError('invalid')
  return input.trim()
}

export function opportunityLink(input: string): string {
  if (!input) return ''
  if (/\s|\\/.test(input)) return opportunityError('invalidLink')
  let url: URL
  try { url = new URL(input) } catch { return opportunityError('invalidLink') }
  if (url.protocol !== 'https:' || url.username || url.password || url.port || !/^(?:[a-z0-9-]+\.)+[a-z][a-z0-9-]*$/i.test(url.hostname) ||
      /\.(?:localhost|local|lan|internal|test|invalid)$/i.test(url.hostname)) return opportunityError('invalidLink')
  return url.href
}

function sourceIsCoded(link: string) {
  const hostname = new URL(link).hostname
  return ['codingeducation.us','codededucation.com'].some(domain => hostname === domain || hostname.endsWith('.'+domain))
}

function dateField(input: unknown) {
  const date = field(input, 10)
  if (!date) return date
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return opportunityError('invalidDate')
  const instant = new Date(date + 'T00:00:00Z')
  if (!Number.isFinite(+instant) || instant.toISOString().slice(0,10) !== date) return opportunityError('invalidDate')
  return date
}

function localCalendarDay(now: Date, timeZone: string) {
  return new Intl.DateTimeFormat('en-CA', {timeZone, year:'numeric', month:'2-digit', day:'2-digit'}).format(now)
}

export function opportunityIsExpired(opportunity: Pick<OpportunityFields,'deadline' | 'deadlineZone'>, now = new Date()) {
  return Boolean(opportunity.deadline && opportunity.deadlineZone && opportunity.deadline < localCalendarDay(now, opportunity.deadlineZone))
}

export function effectiveOpportunityStatus(item: Opportunity, now = new Date()): OpportunityStatus {
  return item.status === 'published' && opportunityIsExpired(item, now) ? 'closed' : item.status
}

export function publicOpportunity(item: Opportunity, now = new Date()): Opportunity | undefined {
  if (!item.review || item.origin === 'proposal' || !['published','closed'].includes(item.status)) return
  const {review: _review, editor: _editor, ...shared} = item
  const status = effectiveOpportunityStatus(item, now)
  return {...shared, status, officialLink: status === 'closed' ? '' : shared.officialLink}
}

export function orderedOpportunities(list: Opportunity[]) {
  return [...list].sort((first,second) => Number(second.featured) - Number(first.featured) ||
    (first.deadline || '9999').localeCompare(second.deadline || '9999') || second.updatedAt.localeCompare(first.updatedAt))
}

const matchingLanguages = {es:'Español',en:'English',pt:'Português'} as const
export function matchingOpportunityStars(
  opportunity: Pick<OpportunityFields,'relatedProgram'|'language'>,
  stars: readonly {userId:string; programs:readonly string[]; languages:readonly string[]}[],
) {
  if (!opportunity.relatedProgram) return []
  const language = opportunity.language === 'es' || opportunity.language === 'en' || opportunity.language === 'pt'
    ? matchingLanguages[opportunity.language] : undefined
  // Unknown requirements and multiple languages do not imply fluency.
  if (opportunity.language === 'other' || opportunity.language === 'multiple') return []
  return stars.filter(star => star.programs.includes(opportunity.relatedProgram) &&
    (!language || star.languages.includes(language))).map(star=>star.userId)
}

export function normalizeOpportunity(input: Record<string,unknown>, publishing: boolean, now = new Date()): {fields: OpportunityFields; reviewNote: string} {
  const title = field(input.title, 120)
  if (title.length < 4) return opportunityError('invalidTitle')
  const deadline = dateField(input.deadline)
  const eventDate = dateField(input.eventDate)
  const deadlineZone = deadline ? field(input.deadlineZone, 60) : ''
  if (deadlineZone) {
    try { localCalendarDay(now, deadlineZone) } catch { return opportunityError('invalidDate') }
  }
  const cost = choice(input.cost, opportunityCosts)
  let amount: number | null = null
  let currency = ''
  if (cost === 'paid') {
    const enteredAmount = field(input.amount, 16).replace(',', '.')
    currency = field(input.currency, 3).toUpperCase()
    if (enteredAmount) {
      if (!/^\d{1,7}(\.\d{1,3})?$/.test(enteredAmount) || Number(enteredAmount) <= 0) return opportunityError('invalidCost')
      amount = Number(enteredAmount)
    }
    if (currency && !Intl.supportedValuesOf('currency').includes(currency)) return opportunityError('invalidCost')
    if (publishing && (!amount || !currency)) return opportunityError('invalidCost')
  }
  const fields: OpportunityFields = {
    title, deadline, deadlineZone, eventDate, cost, amount, currency,
    englishTitle: field(input.englishTitle, 120),
    description: field(input.description, 1200),
    englishDescription: field(input.englishDescription, 1200),
    organizer: field(input.organizer, 120),
    requirements: field(input.requirements, 600),
    location: field(input.location, 140),
    category: choice(input.category, opportunityCategories),
    origin: choice(input.origin, opportunityOrigins),
    relatedProgram: choice(input.relatedProgram ?? '', opportunityPrograms),
    format: choice(input.format, opportunityFormats),
    language: choice(input.language, opportunityLanguages),
    officialLink: opportunityLink(field(input.officialLink, 1500)),
    sourceLink: opportunityLink(field(input.sourceLink, 1500)),
    featured: input.featured === true,
  }
  const reviewNote = field(input.verification, 420)
  if (publishing) {
    if (fields.origin === 'proposal' || input.confirmed !== true || reviewNote.length < 8) return opportunityError('verificationNeeded')
    if (fields.description.length < 12 || fields.organizer.length < 2 || !fields.officialLink || !fields.sourceLink) return opportunityError('invalidSource')
    if (fields.origin === 'official' && !sourceIsCoded(fields.sourceLink)) return opportunityError('invalidSource')
    if (opportunityIsExpired(fields, now)) return opportunityError('expiredDeadline')
  }
  return {fields, reviewNote}
}
