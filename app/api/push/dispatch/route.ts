import { NextRequest, NextResponse } from 'next/server'
import { authorizedPushDispatch, pushConfiguration } from '@/lib/push-config'
import { dispatchPush } from '@/lib/push-dispatch'

export const runtime = 'nodejs'
const headers = {'Cache-Control':'private, no-store'}
export async function GET(req: NextRequest) {
  if (!pushConfiguration() || !authorizedPushDispatch(req.headers.get('authorization')))
    return NextResponse.json({error:'No disponible.'},{status:404,headers})
  try { return NextResponse.json({sent:await dispatchPush(true)},{headers}) }
  catch { return NextResponse.json({error:'No pudimos procesar los avisos.'},{status:503,headers}) }
}
