'use client'
import IconButton from '@mui/material/IconButton'
import {useEffect,useState} from 'react'

export function PwaBoot({base}) {
  useEffect(()=>{
    if(!('serviceWorker' in navigator) || process.env.NODE_ENV==='development') return
    navigator.serviceWorker.register(base+'/sw.js',{scope:base+'/'}).catch(()=>{})
  },[base])
  return null
}

export function InstallButton({label}) {
  const [prompt,setPrompt]=useState(null)
  useEffect(()=>{
    const available=event=>{event.preventDefault();setPrompt(event)}
    const installed=()=>setPrompt(null)
    window.addEventListener('beforeinstallprompt',available)
    window.addEventListener('appinstalled',installed)
    return ()=>{window.removeEventListener('beforeinstallprompt',available);window.removeEventListener('appinstalled',installed)}
  },[])
  if (!prompt) return null
  return <IconButton className="icon install" type="button" aria-label={label} title={label} onClick={async()=>{
    try {await prompt.prompt()} finally {setPrompt(null)}
  }}><i className="ph ph-download-simple" aria-hidden="true"/></IconButton>
}
