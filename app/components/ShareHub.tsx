'use client'

import { useState } from 'react'
import { Copy, ExternalLink, MessageCircle } from 'lucide-react'
import { uiLanguage } from '@/lib/ui-language'
import { shareTemplates, shareMessage, whatsappHref, type ShareTemplate } from '@/lib/share-hub'

const labels={
  es:{heading:'Compartir por WhatsApp',intro:'Prepara un mensaje y elige a quién enviarlo desde WhatsApp.',jdp:'Reuniones y solicitudes',activities:'Talleres',opportunities:'Oportunidades',hub:'Acceso al Hub',template:'Mensaje',copy:'Copiar mensaje',copied:'Mensaje copiado.',failed:'Selecciona el texto para copiarlo.',open:'Abrir WhatsApp',hint:'Comparte el mensaje con los grupos y contactos autorizados por coordinación.'},
  en:{heading:'Share on WhatsApp',intro:'Prepare a message and choose who to send it to in WhatsApp.',jdp:'Meetings and applications',activities:'Workshops',opportunities:'Opportunities',hub:'Hub access',template:'Message',copy:'Copy message',copied:'Message copied.',failed:'Select the text to copy it.',open:'Open WhatsApp',hint:'Share the message with the groups and contacts authorized by coordination.'}
}
export default function ShareHub(){
  const language=uiLanguage(),t=labels[language==='en'?'en':'es']
  const [template,setTemplate]=useState<ShareTemplate>('hub')
  const [status,setStatus]=useState('')
  const message=shareMessage(template,language)
  async function copy(){try{await navigator.clipboard.writeText(message);setStatus(t.copied)}catch{setStatus(t.failed)}}
  return <section className="academy-share" aria-label={t.heading}>
    <div className="academy-panel-heading"><MessageCircle size={22} aria-hidden="true"/><div><h2>{t.heading}</h2><p>{t.intro}</p></div></div>
    <label>{t.template}<select value={template} onChange={e=>{setTemplate(e.target.value as ShareTemplate);setStatus('')}}>
      {shareTemplates.map(key=><option value={key} key={key}>{t[key]}</option>)}
    </select></label>
    <pre className="academy-message">{message}</pre>
    <p className="academy-muted">{t.hint}</p>
    <div className="academy-actions">
      <button className="secondary-button" onClick={()=>void copy()}><Copy size={17} aria-hidden="true"/> {t.copy}</button>
      <a className="primary" href={whatsappHref(message)} target="_blank" rel="noopener noreferrer">{t.open} <ExternalLink size={15} aria-hidden="true"/></a>
    </div>
    {status&&<p role="status">{status}</p>}
  </section>
}
