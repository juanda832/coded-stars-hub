import { after, NextRequest, NextResponse } from 'next/server'
import { dispatchPush } from '@/lib/push-dispatch'
import { currentUser } from '@/lib/auth'
import { checkMutationRequest } from '@/lib/mutation-request'
import { saveOpportunity, visibleOpportunities } from '@/lib/opportunities-store'
import { WorkflowError } from '@/lib/workflow-error'

export const runtime = 'nodejs'
const headers = {'Cache-Control':'private, no-store','Referrer-Policy':'no-referrer'}

function denied(error: string, status: number) {
  return NextResponse.json({error}, {status,headers})
}
function failure(error: unknown) {
  if (error instanceof WorkflowError) {
    const key = /^[a-zA-Z]+$/.test(error.message) ? error.message : error.status === 401 ? 'noSession' : error.status === 403 ? 'forbidden' : 'invalid'
    return denied(key, error.status)
  }
  return denied('unavailable',503)
}
export async function GET() {
  try {
    const user = await currentUser()
    if (!user) return denied('noSession',401)
    return NextResponse.json({items:await visibleOpportunities(user)}, {headers})
  } catch (error) { return failure(error) }
}
export async function POST(request: NextRequest) {
  try {
    const user = await currentUser()
    if (!user) return denied('noSession',401)
    if (user.role !== 'admin') return denied('forbidden',403)
    checkMutationRequest(request.headers, process.env.VERCEL === '1')
    const length = Number(request.headers.get('content-length'))
    if (length > 10000) return denied('invalid',413)
    const raw = await request.text()
    if (raw.length > 10000) return denied('invalid',413)
    let input: unknown
    try { input = JSON.parse(raw) } catch { return denied('invalid',400) }
    if (!input || typeof input !== 'object' || Array.isArray(input)) return denied('invalid',400)
    const {item, queued} = await saveOpportunity(user, input as Record<string,unknown>)
    if (queued > 0) after(async () => {
      try { await dispatchPush() } catch { console.warn('Opportunity push delivery deferred.') }
    })
    return NextResponse.json({item}, {headers})
  } catch (error) { return failure(error) }
}
