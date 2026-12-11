import type { MetadataRoute } from 'next'

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/',
    name: 'CODED Stars Hub',
    short_name: 'Stars Hub',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    background_color: '#f5f3fa',
    theme_color: '#301b54',
    icons: [
      {src:'/brand/app-192.png',sizes:'192x192',type:'image/png',purpose:'any'},
      {src:'/brand/app-512.png',sizes:'512x512',type:'image/png',purpose:'any'},
      {src:'/brand/app-maskable.png',sizes:'512x512',type:'image/png',purpose:'maskable'},
    ],
  }
}
