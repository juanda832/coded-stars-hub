'use client'

import type {User} from './types.ts'
import {viewHeader,viewKey,changedView} from './workspace-view.ts'

// A document is pinned to its first valid snapshot. Switching profile or
// starting/ending a tour navigates to a new document. A late callback in the
// old tab can never inherit another tab's target by reading its cookies.
let pinned:string|undefined
export function pinView(user:User) {
  const tour=new URLSearchParams(window.location.search).get('recorrido')
  if(tour && tour!=='exit' && (!user.reviewer || user.role!==tour))return false
  if(tour==='exit' && user.reviewer)return false
  const key=viewKey(user)
  pinned ??= key
  return pinned===key
}
export const snapshotFetch:typeof fetch=(input,options)=>{
  const headers=new Headers(options?.headers)
  if(pinned)headers.set(viewHeader,pinned)
  return fetch(input,{...options,headers})
}
export async function workspaceFetch(path:string, options:RequestInit={}) {
  if(!pinned || !path.startsWith('/api/'))throw new Error(changedView)
  const headers=new Headers(options.headers)
  headers.set(viewHeader,pinned)
  const response=await fetch(path,{...options,headers,cache:'no-store'})
  // Modules return different error codes. Recheck the current view before
  // treating an ordinary version conflict as a profile change.
  if(response.status===409||response.status===401)window.dispatchEvent(new Event('coded-check-view'))
  return response
}
