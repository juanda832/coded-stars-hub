import { createHmac, timingSafeEqual } from 'crypto'
import { cookies, headers } from 'next/headers'
import { directoryUsers, recordAccountVisit } from './user-directory'
import { requirePersonalAccess } from './auth-mode'
import { resolvePersonalUser } from './auth-policy'
import { User } from './types'
import { reviewRole } from './review-policy'
import {users as examples} from './demo-users'
import {checkMutationRequest} from './mutation-request'
import {assertExpectedView,viewHeader} from './workspace-view'
import {accountRole} from './account-roles'
const secret = process.env.SESSION_SECRET || (process.env.NODE_ENV === 'production' ? '' : 'local-demo-secret-change-before-deploy')
function sign(value: string) { if (!secret) throw new Error('SESSION_SECRET is required'); return createHmac('sha256',secret).update(value).digest('hex') }
export function makeSession(id: string) { if(requirePersonalAccess())throw new Error('Demo sessions are disabled for personal access'); const expires = Date.now() + 7*24*60*60*1000; const payload = `${id}.${expires}`; return `${payload}.${sign(payload)}` }
async function reviewedUser(identity:User|null,ignoreReview:boolean,mutation:boolean){
 if(!identity)return null
 const jar=await cookies()
 const user=accountRole(identity,jar.get('coded_account_role')?.value)
 const role=reviewRole(user,jar.get('coded_review')?.value,process.env.CODED_ALLOW_REAL_ACCOUNTS==='true')
 const actor=role==='star'||role==='host'
  ?examples.find(item=>item.id===(role==='star'?'star-1':'host-1'))!
  :user
 const view=role?{...actor,reviewer:{id:user.id,name:user.name}}:user
 const request=await headers()
 if(mutation)checkMutationRequest(request,process.env.VERCEL==='1')
 // Local non-browser integration clients can omit the header. Every hosted
 // mutation and every browser write must name the view that opened the form.
 assertExpectedView(request.get(viewHeader),view,mutation && (process.env.VERCEL==='1'||request.has('sec-fetch-site')))
 return ignoreReview?user:view
}
export async function currentUser({ignoreReview=false,mutation=false}:{ignoreReview?:boolean;mutation?:boolean}={}): Promise<User | null> {
 if(requirePersonalAccess()){
  const {auth,currentUser:clerkUser}=await import('@clerk/nextjs/server')
  const session=await auth()
  if(!session.isAuthenticated)return null
  const [identity,directory]=await Promise.all([clerkUser(),directoryUsers()])
  const user=resolvePersonalUser(identity,directory)
  if(user)await recordAccountVisit(user.id)
  return reviewedUser(user,ignoreReview,mutation)
 }
 const raw=(await cookies()).get('coded_session')?.value
 if(!raw)return null
 const [id,expiry,sig,...extra]=raw.split('.'),expires=Number(expiry)
 if(!id||extra.length||!/^[0-9]+$/.test(expiry||'')||!Number.isSafeInteger(expires)||expires<=Date.now()||!/^[a-f0-9]{64}$/.test(sig||''))return null
 const expected=Buffer.from(sign(`${id}.${expiry}`),'hex'),actual=Buffer.from(sig,'hex')
 if(!timingSafeEqual(expected,actual))return null
 return reviewedUser((await directoryUsers()).find(u=>u.id===id)??null,ignoreReview,mutation)
}
