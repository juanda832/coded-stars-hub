import { NextRequest, NextResponse } from 'next/server'
import { currentUser } from '@/lib/auth'
import { withDatabase } from '@/lib/database'
import { checkMutationRequest } from '@/lib/mutation-request'
import { pushConfiguration } from '@/lib/push-config'
import { pushDeviceAction } from '@/lib/push-store'
import { assertAccountAccess } from '@/lib/user-directory'
import { WorkflowError } from '@/lib/workflow-error'

export const runtime = 'nodejs'
const headers = {'Cache-Control':'private, no-store'}

function failure(error: unknown) {
  return NextResponse.json({error:error instanceof WorkflowError ? error.message : 'No pudimos actualizar los avisos del dispositivo.'},
    {status:error instanceof WorkflowError ? error.status : 503,headers})
}

export async function GET() {
  try {
    const user = await currentUser()
    if (!user) throw new WorkflowError('Inicia sesión.',401)
    await withDatabase(()=>assertAccountAccess(user))
    return NextResponse.json({publicKey:user.reviewer ? null : pushConfiguration()?.publicKey ?? null},{headers})
  } catch (error) { return failure(error) }
}

export async function POST(req: NextRequest) {
  try {
    const user = await currentUser()
    if (!user) throw new WorkflowError('Inicia sesión.',401)
    checkMutationRequest(req.headers,process.env.VERCEL === '1')
    if (Number(req.headers.get('content-length')) > 4500) throw new WorkflowError('Solicitud demasiado larga.',413)
    const raw = await req.text()
    if (raw.length > 4500) throw new WorkflowError('Solicitud demasiado larga.',413)
    let body: Record<string,unknown>
    try { body = JSON.parse(raw) } catch { throw new WorkflowError('Solicitud inválida.') }
    if (!body || typeof body !== 'object' || Array.isArray(body)) throw new WorkflowError('Solicitud inválida.')
    return NextResponse.json(await withDatabase(async()=>{
      await assertAccountAccess(user)
      return pushDeviceAction(user,body)
    }),{headers})
  } catch (error) { return failure(error) }
}
