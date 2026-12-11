/* The Hub keeps private content on the network. The offline response is built here. */
const offlinePage = `<!doctype html><html lang="es"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="theme-color" content="#301b54"><title>CODED Stars Hub</title>
<style>body{margin:0;min-height:100svh;display:grid;place-items:center;background:#f5f3fa;color:#291c40;font:16px/1.6 system-ui,sans-serif}main{width:min(31rem,calc(100% - 3rem));padding:2rem 0}h1{font-size:clamp(1.8rem,5vw,2.4rem);line-height:1.2}b{color:#572c96}a{display:inline-flex;align-items:center;min-height:44px;padding:0 1rem;background:#5525a4;color:#fff;border-radius:.65rem;font-weight:650}a:focus-visible{outline:3px solid #241836;outline-offset:4px}[hidden]{display:none}</style></head>
<body><main><b>CODED Stars Hub</b>
<section id="es"><h1>Estás sin conexión</h1><p>Conéctate para ver reuniones, mensajes y tu información. Vuelve a abrir el Hub para continuar y comprueba el estado de cualquier cambio que intentaste guardar.</p><a href="/">Volver al Hub</a></section>
<section id="en" hidden><h1>You’re offline</h1><p>Reconnect to view meetings, messages, and your information. Open the Hub again to continue and check the status of any changes you tried to save.</p><a href="/">Return to the Hub</a></section>
</main><script>const lang=document.cookie.match(/(?:^|; )coded-language=(en|es)(?:;|$)/)?.[1]||navigator.language.slice(0,2);if(lang==='en'){document.documentElement.lang='en';document.getElementById('es').hidden=true;document.getElementById('en').hidden=false}</script></body></html>`

self.addEventListener('activate', event => event.waitUntil(self.clients.claim()))
self.addEventListener('message', event => {
  if (event.data?.type === 'ACTIVATE_HUB_UPDATE') event.waitUntil(self.skipWaiting())
})
self.addEventListener('fetch', event => {
  const request = event.request
  if (request.method !== 'GET' || request.mode !== 'navigate' || new URL(request.url).origin !== self.location.origin) return
  event.respondWith(fetch(request).catch(() => new Response(offlinePage, {
    status: 503,
    headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' },
  })))
})

// Only an opaque, revocable device binding is persisted. No identity or payload is cached.
function pushBinding(write, value) {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('coded-hub-device-notifications', 1)
    request.onupgradeneeded = () => request.result.createObjectStore('preferences')
    request.onerror = () => reject(request.error)
    request.onsuccess = () => {
      const db = request.result
      const transaction = db.transaction('preferences', write ? 'readwrite' : 'readonly')
      const store = transaction.objectStore('preferences')
      const action = write ? (value ? store.put(value,'binding') : store.delete('binding')) : store.get('binding')
      transaction.oncomplete = () => { db.close(); resolve(write ? true : action.result) }
      transaction.onabort = () => { db.close(); reject(transaction.error) }
    }
  })
}

self.addEventListener('message', event => {
  if (event.data?.type !== 'HUB_PUSH_BINDING' || !event.ports[0] || !event.source?.url?.startsWith(self.location.origin + '/')) return
  const binding = event.data.binding
  if (binding !== null && (typeof binding !== 'string' || !/^[0-9a-f-]{36}$/.test(binding))) return
  const reply = event.ports[0]
  event.waitUntil(pushBinding(true,binding).then(async () => {
    if (!binding) {
      for (const notification of await self.registration.getNotifications()) if (notification.tag.startsWith('hub-')) notification.close()
    }
    reply.postMessage(true)
  }).catch(() => reply.postMessage(false)))
})

self.addEventListener('push', event => {
  event.waitUntil((async () => {
    let data
    try { data = event.data?.json() } catch { return }
    if (!data || !/^[0-9a-f]{32}$/.test(data.tag) || !['es','en'].includes(data.language)) return
    const binding = await pushBinding(false).catch(() => undefined)
    if (!binding || binding !== data.binding) return
    await self.registration.showNotification('CODED Stars Hub', {
      body: data.language === 'en' ? 'You have a new update. Open the Hub to view it.' : 'Tienes un aviso nuevo. Abre el Hub para verlo.',
      icon: '/brand/app-192.png',
      tag: 'hub-' + data.tag,
    })
  })())
})

self.addEventListener('pushsubscriptionchange', event => {
  event.waitUntil(pushBinding(true,null).catch(() => {}))
})

self.addEventListener('notificationclick', event => {
  if (!event.notification.tag.startsWith('hub-')) return
  event.notification.close()
  const destination = new URL('/#/inicio',self.location.origin)
  event.waitUntil((async () => {
    const tabs = await self.clients.matchAll({type:'window',includeUncontrolled:true})
    const tab = tabs.find(item => new URL(item.url).origin === destination.origin && new URL(item.url).pathname === '/')
    if (tab) {
      const focused = await tab.focus()
      await focused.navigate(destination.href)
    } else await self.clients.openWindow(destination.href)
  })())
})
