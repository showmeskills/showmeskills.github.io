'use client'
import {useEffect} from 'react'
export default function ContactBoot() {
  useEffect(()=>{
    const app=document.getElementById('contact-app')
    let disposed=false
    let cleanup
    if(app) void import('../contact-client.ts').then(({initializeContact})=>{
      if(!disposed) cleanup=initializeContact(app,{useQuery:true})
    })
    return ()=>{disposed=true;cleanup?.()}
  },[])
  return null
}
