'use client'
import SiteLink from './SiteLink'
import IconButton from '@mui/material/IconButton'
import {useEffect,useRef,useState} from 'react'
import {useRouter} from 'next/navigation'
import {base} from '@/site.mjs'

export default function TaliaLauncher({label,title,closeLabel,loading,unavailable,offline,contactPath,contactLabel,children}) {
  const router=useRouter()
  const launcher=useRef(null)
  const dialog=useRef(null)
  const closeButton=useRef(null)
  const initializing=useRef(false)
  const cleanup=useRef(null)
  const [expanded,setExpanded]=useState(false)
  const [ready,setReady]=useState(false)
  const [failed,setFailed]=useState(false)
  const [online,setOnline]=useState(true)

  useEffect(()=>()=>cleanup.current?.(),[])
  useEffect(()=>{
    if(!expanded) return
    const viewport=window.visualViewport
    const panel=dialog.current
    const syncConnection=()=>setOnline(navigator.onLine)
    function fitViewport(){
      panel.style.setProperty('--talia-viewport-height',viewport.height+'px')
      panel.style.setProperty('--talia-keyboard',Math.max(0,window.innerHeight-viewport.height-viewport.offsetTop)+'px')
    }
    syncConnection()
    window.addEventListener('online',syncConnection)
    window.addEventListener('offline',syncConnection)
    if(viewport)fitViewport()
    viewport?.addEventListener('resize',fitViewport)
    viewport?.addEventListener('scroll',fitViewport)
    return ()=>{
      window.removeEventListener('online',syncConnection)
      window.removeEventListener('offline',syncConnection)
      viewport?.removeEventListener('resize',fitViewport)
      viewport?.removeEventListener('scroll',fitViewport)
    }
  },[expanded])

  async function open(){
    const panel=dialog.current
    if(panel.open)return
    // Keep Google's external challenge iframe interactive alongside this dialog.
    panel.show()
    setExpanded(true)
    closeButton.current.focus()
    if(ready || initializing.current)return
    initializing.current=true
    setFailed(false)
    try{
      const {initializeContact}=await import('../contact-client.ts')
      if(panel.isConnected){
        const path=contactPath+'?tab=message'
        cleanup.current=initializeContact(panel.querySelector('#contact-app'),{
          handoff:{href:base+path,navigate:()=>router.push(path)},
        })
        setReady(true)
      }
    }catch{
      setFailed(true)
    }finally{
      initializing.current=false
    }
  }

  function closed(){
    dialog.current.querySelector('#contact-app')?.dispatchEvent(new Event('talia-close'))
    setExpanded(false)
    requestAnimationFrame(()=>launcher.current?.focus())
  }

  return <>
    <IconButton type="button" ref={launcher} className="talia-launcher" aria-label={label}
      aria-haspopup="dialog" aria-expanded={expanded} aria-controls="talia-window" onClick={open}>
      <i className="ph ph-chat-circle-dots" aria-hidden="true" />
    </IconButton>
    <dialog className="talia-window" id="talia-window" aria-labelledby="talia-window-title" ref={dialog}
      onClose={closed} onKeyDown={event=>{
        if(event.key==='Escape' && !event.defaultPrevented){
          event.preventDefault()
          dialog.current.close()
        }
      }}>
      <header className="talia-window-header">
        <h2 id="talia-window-title">{title}</h2>
        <IconButton className="talia-control" type="button" ref={closeButton} aria-label={closeLabel}
          onClick={()=>dialog.current.close()}><i className="ph ph-x" aria-hidden="true" /></IconButton>
      </header>
      <div className="talia-window-body">
        {(!online || failed || !ready)&&<p role="status">
          {!online?offline:failed?unavailable:loading}
          {(!online || failed)&&<> <SiteLink className="text-link" href={base+contactPath}>{contactLabel}</SiteLink></>}
        </p>}
        <div hidden={!ready}>{children}</div>
      </div>
    </dialog>
  </>
}
