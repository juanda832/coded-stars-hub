import { NextRequest, NextResponse } from 'next/server'
import { currentUser } from '@/lib/auth'
import { WorkflowError } from '@/lib/workflow-error'
import { reportPeriod } from '@/lib/institutional-report'
import { institutionalReport } from '@/lib/institutional-report-store'

export const runtime='nodejs'
const headers={'Cache-Control':'private, no-store'}
export async function GET(req:NextRequest){
  try{
    const user=await currentUser()
    if(!user)throw new WorkflowError('Inicia sesión.',401)
    if(user.role!=='admin')throw new WorkflowError('Sin permiso.',403)
    const period=reportPeriod(req.nextUrl.searchParams.get('from'),req.nextUrl.searchParams.get('to'))
    return NextResponse.json(await institutionalReport(user,period),{headers})
  }catch(error){
    return NextResponse.json({error:error instanceof WorkflowError?error.message:'El informe no está disponible.'},{status:error instanceof WorkflowError?error.status:503,headers})
  }
}
