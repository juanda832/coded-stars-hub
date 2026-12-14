'use client'
import { useEffect, useState, useSyncExternalStore } from 'react'
import {pinView,snapshotFetch} from '@/lib/workspace-fetch'
import { createHubClient } from '@/lib/hub-client'

export function useHubSnapshot() {
  const [client] = useState(() => createHubClient({ acceptView:pinView, fetcher:snapshotFetch, online: () => typeof navigator === 'undefined' || navigator.onLine }))
  const state = useSyncExternalStore(client.subscribe, client.getSnapshot, client.getServerSnapshot)
  useEffect(() => {
    client.start()
    void client.refresh()
    const visibleRefresh = () => {
      const snapshot = client.getSnapshot()
      if (document.visibilityState === 'visible' && snapshot.phase !== 'signed_out' && !snapshot.refreshing) void client.refresh()
    }
    const connected = () => { if (client.getSnapshot().phase !== 'signed_out') void client.refresh() }
    const disconnected = () => client.offline()
    const timer = setInterval(() => {
      if (client.getSnapshot().data && navigator.onLine) visibleRefresh()
    }, 30000)
    window.addEventListener('coded-check-view', connected)
    window.addEventListener('focus', visibleRefresh)
    document.addEventListener('visibilitychange', visibleRefresh)
    window.addEventListener('online', connected)
    window.addEventListener('offline', disconnected)
    return () => {
      clearInterval(timer)
      window.removeEventListener('focus', visibleRefresh)
      document.removeEventListener('visibilitychange', visibleRefresh)
      window.removeEventListener('online', connected)
      window.removeEventListener('offline', disconnected)
      window.removeEventListener('coded-check-view', connected)
      client.stop()
    }
  }, [client])
  return { ...state, refresh: client.refresh, reset: client.reset }
}
