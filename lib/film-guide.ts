import type {VideoPublication} from './audiovisual'

export const topics = {
  destinations:['Destinos','Destinations'], competition:['Competencias STEAM','STEAM competitions'],
  technology:['IA y programación','AI and coding'], space:['Espacio','Space'],
  ideas:['Sostenibilidad','Sustainability'], voices:['Experiencias y cultura','Stories and culture'],
} as const

// Match by provider id, not the editable title or publication id.
const guide: Record<string,{scene:string; topic:keyof typeof topics; auto:boolean}> = {
  "bh0uaHpQn9A": {
    "scene": "island-light",
    "topic": "destinations",
    "auto": true
  },
  "u2YrDbswN-E": {
    "scene": "thames",
    "topic": "destinations",
    "auto": true
  },
  "xXVRsuYtzIY": {
    "scene": "skytree",
    "topic": "destinations",
    "auto": true
  },
  "mog9IyT0CPU": {
    "scene": "orion",
    "topic": "space",
    "auto": false
  },
  "eLflF74pC6Q": {
    "scene": "arena",
    "topic": "competition",
    "auto": true
  },
  "xB2gPxYOYxM": {
    "scene": "radcliffe",
    "topic": "competition",
    "auto": true
  },
  "ORPi8lX0kJ4": {
    "scene": "tokyo-station",
    "topic": "competition",
    "auto": true
  },
  "mYTvg2abusc": {
    "scene": "artemis",
    "topic": "space",
    "auto": false
  },
  "svC_8Qg5KYM": {
    "scene": "electric-flight",
    "topic": "destinations",
    "auto": true
  },
  "ZsRTSLLKYhY": {
    "scene": "compute",
    "topic": "technology",
    "auto": true
  },
  "v_TlRv9_vE8": {
    "scene": "alma",
    "topic": "ideas",
    "auto": true
  },
  "f-XWsnd0ZFU": {
    "scene": "lab",
    "topic": "technology",
    "auto": true
  },
  "Idu4iOjLdJI": {
    "scene": "pi",
    "topic": "voices",
    "auto": true
  },
  "jzoKBXgpVZo": {
    "scene": "meguro",
    "topic": "voices",
    "auto": true
  }
}
export function film(post:VideoPublication) {
  const source=post.video.source
  return source.provider==='youtube' ? guide[source.id] : undefined
}
