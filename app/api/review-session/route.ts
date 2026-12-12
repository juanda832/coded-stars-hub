import {NextRequest,NextResponse} from 'next/server'
import {currentUser} from '@/lib/auth'
import {checkMutationRequest} from '@/lib/mutation-request'
import {reviewRole} from '@/lib/review-policy'
import {preparePresentationCase, preparePresentationWalkthrough, finishPresentationCase} from '@/lib/presentation-case'
import {WorkflowError} from '@/lib/workflow-error'
import {prepareEducationTour} from '@/lib/education-tour-store'
import {permittedReviewTour} from '@/lib/review-tour'
import type {Role} from '@/lib/types'
export const runtime='nodejs'
const headers={'Cache-Control':'no-store'}
export async function POST(req:NextRequest){
 try{
  const user=await currentUser(true)
  if(!user)return NextResponse.json({error:'Inicia sesión.'},{status:401,headers})
  if(user.role!=='admin')throw new WorkflowError('Solo administración puede abrir un recorrido de prueba.',403)
  checkMutationRequest(req.headers,process.env.VERCEL==='1')
  const raw=await req.text();if(raw.length>200)throw new WorkflowError('Solicitud inválida.')
  let body:Record<string,unknown>;try{body=JSON.parse(raw)}catch{throw new WorkflowError('Solicitud inválida.')}
  if(!body||!['star','host','admin','exit'].includes(String(body.role)))throw new WorkflowError('Elige un recorrido válido.')
  if(body.role!=='exit'&&process.env.CODED_ALLOW_REAL_ACCOUNTS==='true')throw new WorkflowError('Los recorridos ficticios están deshabilitados al usar datos reales.',403)
  if(body.prepareCase!==undefined&&(body.prepareCase!==true||body.role!=='admin'||body.finishCase!==undefined))
   throw new WorkflowError('El caso se prepara desde Coordinación.')
  if(body.finishCase!==undefined&&(body.role!=='admin'||typeof body.finishCase!=='string'||!reviewRole(user,req.cookies.get('coded_review')?.value,false)))
   throw new WorkflowError('Abre el recorrido de prueba antes de preparar el cierre.',403)
  if(body.prepareWalkthrough!==undefined&&(body.role!=='host'||body.prepareCase!==undefined||body.finishCase!==undefined||
      !['incident','success'].includes(String(body.prepareWalkthrough))))
   throw new WorkflowError('Elige un caso de demostración válido.')
  if(body.prepareTour!==undefined&&(!permittedReviewTour(body.prepareTour,body.role as Role)||body.prepareCase!==undefined||body.finishCase!==undefined||body.prepareWalkthrough!==undefined))
   throw new WorkflowError('Elige un recorrido guiado válido.')
  if(body.prepareTour!==undefined)await prepareEducationTour(user)
  const presentation=body.prepareWalkthrough==='incident'||body.prepareWalkthrough==='success'
   ?await preparePresentationWalkthrough(user,body.prepareWalkthrough):undefined
  const meetingId=body.prepareCase?await preparePresentationCase(user)
   :typeof body.finishCase==='string'?await finishPresentationCase(user,body.finishCase):undefined
  const response=NextResponse.json({ok:true,meetingId,presentationId:presentation?.id},{headers})
  response.cookies.set('coded_review',body.role==='exit'?'':`${user.id}:${body.role}`,{httpOnly:true,sameSite:'strict',secure:process.env.VERCEL==='1',path:'/',maxAge:body.role==='exit'?0:8*3600})
  return response
 }catch(error){return NextResponse.json({error:error instanceof WorkflowError?error.message:'No pudimos abrir el recorrido. Intenta de nuevo.'},{status:error instanceof WorkflowError?error.status:503,headers})}
}
