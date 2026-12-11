import 'server-only'
import { randomUUID } from 'node:crypto'
import { records, saveRecord, starProfiles } from './store'
import { pushConfiguration } from './push-config'
import { queueOpportunityPush } from './push-store'
import { assertAccountAccess } from './user-directory'
import { withHubStore } from './review-session'
import { matchingOpportunityStars, normalizeOpportunity, opportunityError, orderedOpportunities, publicOpportunity, type Opportunity } from './opportunities'
import type { User } from './types'

const collection = 'opportunities'
export async function visibleOpportunities(user: User) {
  return withHubStore(user, async () => {
    await assertAccountAccess(user)
    const items = await records<Opportunity>(collection)
    if (user.role === 'admin') return orderedOpportunities(items)
    return orderedOpportunities(items.flatMap(item => publicOpportunity(item) ?? []))
  })
}

export async function saveOpportunity(user: User, input: Record<string,unknown>) {
  return withHubStore(user, async () => {
    await assertAccountAccess(user)
    if (user.role !== 'admin') return opportunityError('forbidden',403)
    if (input.action !== 'save' && input.action !== 'transition') return opportunityError('invalid')
    if (input.id !== undefined && (typeof input.id !== 'string' || !/^[0-9a-f-]{36}$/.test(input.id))) return opportunityError('invalid')

    const before = input.id ? (await records<Opportunity>(collection)).find(item => item.id === input.id) : undefined
    if (input.id && !before) return opportunityError('notFound',404)
    if (before && before.version !== input.version) return opportunityError('stale',409)

    const now = new Date()
    const stamp = now.toISOString()
    if (input.action === 'transition') {
      if (!before) return opportunityError('notFound',404)
      if (input.status !== 'archived' && (input.status !== 'closed' || before.status !== 'published')) return opportunityError('transitionDenied',409)
      if (before.status === input.status) return {item:before, queued:0}
      // Retirement keeps the approved snapshot; an edit still requires a new review.
      const retired: Opportunity = {...before, status:input.status, updatedAt:stamp, version:before.version+1}
      await saveRecord(collection, retired.id, retired)
      return {item:retired, queued:0}
    }

    if (input.status !== 'draft' && input.status !== 'published') return opportunityError('invalid')
    const publishing = input.status === 'published'
    const publishedBefore = Boolean(before?.editor?.publishedBefore || before?.review)
    const {fields, reviewNote} = normalizeOpportunity(input, publishing, now)
    const saved: Opportunity = {
      ...fields,
      id: before?.id ?? randomUUID(),
      status: input.status,
      createdAt: before?.createdAt ?? stamp,
      updatedAt: stamp,
      version: (before?.version ?? 0)+1,
      editor: { verification: reviewNote, publishedBefore: publishing || publishedBefore },
      ...(publishing ? {review:{approvedAt:stamp, approvedBy:user.id}} : {}),
    }
    await saveRecord(collection, saved.id, saved)
    const queue = publishing && !publishedBefore && !user.reviewer && saved.relatedProgram &&
      process.env.CODED_PUSH_OPPORTUNITY_MATCHES === 'true' && pushConfiguration()
    const queued = queue ? await queueOpportunityPush(matchingOpportunityStars(saved,await starProfiles()),saved.id) : 0
    return {item:saved, queued}
  })
}
