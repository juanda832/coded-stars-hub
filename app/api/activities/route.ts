import { NextRequest,NextResponse } from 'next/server'
import { currentUser } from '@/lib/auth'
import { checkMutationRequest } from '@/lib/mutation-request'
import { WorkflowError } from '@/lib/workflow-error'
import { activitiesFor,changeActivity } from '@/lib/activities-store'

export const runtime='nodejs'
const headers={'Cache-Control':'private, no-store','Referrer-Policy':'no-referrer'}
function denied(error:string,status:number){return NextResponse.json({error},{status,headers})}
function failure(error:unknown) {
  if(error instanceof WorkflowError)return denied(/^[a-zA-Z]+$/.test(error.message)?error.message:error.status===401?'noSession':error.status===403?'forbidden':'invalid',error.status)
  return denied('unavailable',503)
}
export async function GET(){
  try {
    const user=await currentUser()
    if(!user)return denied('noSession',401)
    return NextResponse.json(await activitiesFor(user),{headers})
  }catch(error){return failure(error)}
}
export async function POST(request:NextRequest){
  try{
    const user=await currentUser()
    if(!user)return denied('noSession',401)
    checkMutationRequest(request.headers,process.env.VERCEL==='1')
    if(Number(request.headers.get('content-length'))>24000)return denied('invalid',413)
    const raw=await request.text()
    if(raw.length>24000)return denied('invalid',413)
    let value:unknown
    try{value=JSON.parse(raw)}catch{return denied('invalid',400)}
    if(!value||typeof value!=='object'||Array.isArray(value))return denied('invalid',400)
    return NextResponse.json(await changeActivity(user,value as Record<string,unknown>),{headers})
  }catch(error){return failure(error)}
}
