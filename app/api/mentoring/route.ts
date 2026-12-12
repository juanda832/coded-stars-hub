import { NextRequest, NextResponse } from 'next/server'
import { currentUser } from '@/lib/auth'
import { checkMutationRequest } from '@/lib/mutation-request'
import { changeMentoring, mentoringFor } from '@/lib/mentoring-store'
import { withHubStore } from '@/lib/review-session'
import { assertAccountAccess } from '@/lib/user-directory'
import { WorkflowError } from '@/lib/workflow-error'

export const runtime = 'nodejs'
const headers = { 'Cache-Control': 'private, no-store', 'Referrer-Policy': 'no-referrer' }
function failure(error: unknown) {
  if (!(error instanceof WorkflowError)) return NextResponse.json({ error: 'unavailable' }, { status: 503, headers })
  return NextResponse.json({ error: /^[a-z_]+$/.test(error.message) ? error.message : 'unavailable' }, { status: error.status, headers })
}

export async function GET() {
  try {
    const user = await currentUser()
    if (!user) throw new WorkflowError('sign_in', 401)
    return await withHubStore(user, async () => {
      await assertAccountAccess(user)
      return NextResponse.json(await mentoringFor(user), { headers })
    })
  } catch (error) { return failure(error) }
}

export async function POST(request: NextRequest) {
  try {
    const user = await currentUser()
    if (!user) throw new WorkflowError('sign_in', 401)
    checkMutationRequest(request.headers, process.env.VERCEL === '1')
    if (Number(request.headers.get('content-length')) > 16000) throw new WorkflowError('invalid_mentor', 413)
    const raw = await request.text()
    if (raw.length > 16000) throw new WorkflowError('invalid_mentor', 413)
    let body: Record<string, unknown>
    try { body = JSON.parse(raw) } catch { throw new WorkflowError('invalid_mentor') }
    if (!body || typeof body !== 'object' || Array.isArray(body)) throw new WorkflowError('invalid_mentor')
    return await withHubStore(user, async () => {
      await assertAccountAccess(user)
      await changeMentoring(user, body)
      return NextResponse.json(await mentoringFor(user), { headers })
    })
  } catch (error) { return failure(error) }
}
