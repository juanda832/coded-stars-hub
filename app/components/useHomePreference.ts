'use client'
import {useEffect,useState} from 'react'
import {defaultHomePreference,preferenceScope,readHomePreference,type HomePreference} from '@/lib/home-preferences'
import type {HubData} from '@/lib/types'

/** Preferences are voluntary, scoped and local. No interaction telemetry or profile inference. */
export default function useHomePreference(data:HubData){
 const key='coded-home-v1:'+preferenceScope(data.user,data.workspace)
 const [prefs,setPrefs]=useState<HomePreference>(defaultHomePreference)
 const [ready,setReady]=useState(false)
 useEffect(()=>{
  try{setPrefs(readHomePreference(localStorage.getItem(key)))}catch{setPrefs(defaultHomePreference)}
  setReady(true)
 },[key])
 function update(patch:Partial<HomePreference>){
  let next={...prefs,...patch}
  try {
   const previous=readHomePreference(localStorage.getItem(key))
   next={...previous,...patch}
   localStorage.setItem(key,JSON.stringify(next))
  }catch{}
  setPrefs(next)
 }
 return {prefs,ready,update}
}
