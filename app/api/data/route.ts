import { withHubReadStore } from '@/lib/review-session'
import { NextResponse } from 'next/server'
import { currentUser } from '@/lib/auth'
import { hubDataFor } from '@/lib/hub-data'
import { WorkflowError } from '@/lib/store'
export const runtime='nodejs'
const headers={'Cache-Control':'private, no-store','Referrer-Policy':'no-referrer'}
export async function GET(){
 try{const user=await currentUser();if(!user)return NextResponse.json({error:'Inicia sesión'},{status:401,headers})
 return NextResponse.json(await withHubReadStore(user,()=>hubDataFor(user)),{headers})}
 catch(error){if(error instanceof WorkflowError)return NextResponse.json({error:error.message},{status:error.status,headers});console.error('Hub data unavailable');return NextResponse.json({error:'No pudimos cargar el Hub. Intenta de nuevo en unos momentos.'},{status:503,headers})}
}
