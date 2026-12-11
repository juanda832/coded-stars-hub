import { NextRequest, NextResponse } from 'next/server'
import { currentUser } from '@/lib/auth'
import { demoCredentials, changeDemoCredential } from '@/lib/demo-credential-store'
import { checkMutationRequest } from '@/lib/mutation-request'
import { WorkflowError } from '@/lib/workflow-error'

export const runtime = 'nodejs'
const headers = {'Cache-Control':'no-store'}

function fail(error: unknown) {
  return NextResponse.json({ error: error instanceof WorkflowError ? error.message : 'No pudimos abrir las constancias.' },
    {status:error instanceof WorkflowError ? error.status : 503, headers})
}

export async function GET() {
  try {
    const actor = await currentUser()
    if (!actor) throw new WorkflowError('Inicia sesión.',401)
    return NextResponse.json(await demoCredentials(actor),{headers})
  } catch (error) { return fail(error) }
}
export async function POST(request: NextRequest) {
  try {
    const actor = await currentUser()
    if (!actor) throw new WorkflowError('Inicia sesión.',401)
    checkMutationRequest(request.headers,process.env.VERCEL === '1')
    if (Number(request.headers.get('content-length')) > 1500) throw new WorkflowError('Solicitud inválida.',413)
    const raw = await request.text()
    if (raw.length > 1500) throw new WorkflowError('Solicitud inválida.',413)
    let body
    try { body = JSON.parse(raw) } catch { throw new WorkflowError('Solicitud inválida.') }
    if (!body || typeof body !== 'object' || Array.isArray(body)) throw new WorkflowError('Solicitud inválida.')
    await changeDemoCredential(actor,body)
    return NextResponse.json({ok:true},{headers})
  } catch (error) { return fail(error) }
}
