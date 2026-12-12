import { NextRequest, NextResponse } from 'next/server'
import { makeSession } from '@/lib/auth'
import { directoryUsers } from '@/lib/user-directory'
import { requirePersonalAccess } from '@/lib/auth-mode'
import { checkMutationRequest } from '@/lib/mutation-request'
import { WorkflowError } from '@/lib/workflow-error'
const headers={'Cache-Control':'private, no-store'}
function check(req:NextRequest){
 try{checkMutationRequest(req.headers,false);return null}
 catch(error){return NextResponse.json({error:error instanceof WorkflowError?error.message:'Solicitud inválida'},{status:error instanceof WorkflowError?error.status:400,headers})}
}
function clearViews(response:NextResponse){
 for(const name of ['coded_review','coded_account_role'])response.cookies.set(name,'',{httpOnly:true,sameSite:'strict',path:'/',maxAge:0})
 return response
}
export async function POST(req:NextRequest){
 if(requirePersonalAccess())return NextResponse.json({error:'Usa tu acceso personal para entrar.'},{status:403,headers})
 const blocked=check(req);if(blocked)return blocked
 if(Number(req.headers.get('content-length'))>2048)return NextResponse.json({error:'Solicitud demasiado larga.'},{status:413,headers})
 let input:unknown
 try{const raw=await req.text();if(raw.length>2048)return NextResponse.json({error:'Solicitud demasiado larga.'},{status:413,headers});input=JSON.parse(raw)}catch{return NextResponse.json({error:'Solicitud inválida'},{status:400,headers})}
 if(!input||typeof input!=='object'||Array.isArray(input))return NextResponse.json({error:'Solicitud inválida'},{status:400,headers})
 const {email,password}=input as Record<string,unknown>
 const user=(await directoryUsers()).find(u=>u.email===email)
 if(!user||password!=='Demo2026!')return NextResponse.json({error:'Credenciales incorrectas'},{status:401,headers})
 const res=clearViews(NextResponse.json({user},{headers}))
 res.cookies.set('coded_session',makeSession(user.id),{httpOnly:true,sameSite:'lax',secure:req.nextUrl.protocol==='https:',path:'/',maxAge:604800})
 return res
}
export async function DELETE(req:NextRequest){
 if(requirePersonalAccess())return NextResponse.json({error:'Cierra sesión desde tu cuenta personal.'},{status:405,headers})
 const blocked=check(req);if(blocked)return blocked
 const res=clearViews(NextResponse.json({ok:true},{headers}));res.cookies.delete('coded_session');return res
}
