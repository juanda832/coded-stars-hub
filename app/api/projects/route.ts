import {NextRequest,NextResponse} from 'next/server'
import {currentUser} from '@/lib/auth'
import {checkMutationRequest} from '@/lib/mutation-request'
import {visibleProjects,mutateProject} from '@/lib/projects-store'
import {WorkflowError} from '@/lib/workflow-error'
export const runtime='nodejs'
const headers={'Cache-Control':'private, no-store','Referrer-Policy':'no-referrer'}
const fail=(error:string,status:number)=>NextResponse.json({error},{status,headers})
function failure(error:unknown){
 if(error instanceof WorkflowError)return fail(/^[a-zA-Z]+$/.test(error.message)?error.message:error.status===401?'noSession':error.status===403?'forbidden':'invalid',error.status)
 return fail('unavailable',503)
}
export async function GET(){
 try{
  const user=await currentUser()
  if(!user)return fail('noSession',401)
  return NextResponse.json(await visibleProjects(user),{headers})
 }catch(error){return failure(error)}
}
export async function POST(request:NextRequest){
 try{
  const user=await currentUser()
  if(!user)return fail('noSession',401)
  if(user.role==='host')return fail('forbidden',403)
  checkMutationRequest(request.headers,process.env.VERCEL==='1')
  if(Number(request.headers.get('content-length'))>12000)return fail('invalid',413)
  const raw=await request.text()
  if(raw.length>12000)return fail('invalid',413)
  let input
  try{input=JSON.parse(raw)}catch{return fail('invalid',400)}
  if(!input||typeof input!=='object'||Array.isArray(input))return fail('invalid',400)
  return NextResponse.json({item:await mutateProject(user,input)},{headers})
 }catch(error){return failure(error)}
}
