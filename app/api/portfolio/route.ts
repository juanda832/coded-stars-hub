import { NextRequest, NextResponse } from 'next/server'
import { currentUser } from '@/lib/auth'
import { checkMutationRequest } from '@/lib/mutation-request'
import { changePortfolio, portfolioFor } from '@/lib/portfolio-store'
import { withHubStore } from '@/lib/review-session'
import { assertAccountAccess } from '@/lib/user-directory'
import { WorkflowError } from '@/lib/workflow-error'

export const runtime = 'nodejs'
const headers = { 'Cache-Control': 'private, no-store' }

function failure(error: unknown) {
  if (!(error instanceof WorkflowError)) {
    return NextResponse.json({ error: 'portfolio_unavailable' }, { status: 503, headers })
  }
  const known = ['invalid_entry', 'portfolio_forbidden', 'entry_conflict', 'entry_unavailable', 'portfolio_full', 'sign_in']
  return NextResponse.json({ error: known.includes(error.message) ? error.message : 'request_rejected' }, { status: error.status, headers })
}

export async function GET() {
  try {
    const user = await currentUser()
    if (!user) throw new WorkflowError('sign_in', 401)
    return await withHubStore(user, async () => {
      await assertAccountAccess(user)
      return NextResponse.json(await portfolioFor(user), { headers })
    })
  } catch (error) {
    return failure(error)
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await currentUser()
    if (!user) throw new WorkflowError('sign_in', 401)
    checkMutationRequest(request.headers, process.env.VERCEL === '1')
    if (Number(request.headers.get('content-length')) > 8192) throw new WorkflowError('invalid_entry', 413)
    const raw = await request.text()
    if (raw.length > 8192) throw new WorkflowError('invalid_entry', 413)
    let body: Record<string, unknown>
    try { body = JSON.parse(raw) } catch { throw new WorkflowError('invalid_entry') }
    if (!body || typeof body !== 'object' || Array.isArray(body)) throw new WorkflowError('invalid_entry')
    return await withHubStore(user, async () => {
      await assertAccountAccess(user)
      await changePortfolio(user, body)
      return NextResponse.json(await portfolioFor(user), { headers })
    })
  } catch (error) {
    return failure(error)
  }
}
