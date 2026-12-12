import {NextResponse} from 'next/server'
import {currentUser} from '@/lib/auth'
import {homeContextFor} from '@/lib/home-context-store'
import {WorkflowError} from '@/lib/workflow-error'
export const runtime='nodejs'
const headers={'Cache-Control':'private, no-store','Referrer-Policy':'no-referrer'}
export async function GET(){
 try{
  const user=await currentUser()
  if(!user)return NextResponse.json({error:'noSession'},{status:401,headers})
  return NextResponse.json(await homeContextFor(user),{headers})
 }catch(error){
  const status=error instanceof WorkflowError?error.status:503
  return NextResponse.json({error:status===401?'noSession':'unavailable'},{status,headers})
 }
}
