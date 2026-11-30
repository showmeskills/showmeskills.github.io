'use client'
import Button from '@mui/material/Button'
import {usePathname} from 'next/navigation'
import {useEffect,useRef,useState} from 'react'
import {base} from '@/site.mjs'
import {analyticsForPage,consentKey} from '../analytics.mjs'

function readChoice() {
  try {
    const choice = localStorage.getItem(consentKey)
    if (choice === 'granted' || choice === 'denied') return choice
  } catch {}
  return null
}

export default function Analytics({copy}) {
  const pathname=usePathname()
  const [ready,setReady] = useState(false)
  const [open,setOpen] = useState(false)
  const [choice,setChoice] = useState(null)
  const heading = useRef(null)
  const settings = useRef(null)
  const openedFromSettings = useRef(false)

  useEffect(()=>{
    const analytics = analyticsForPage()
    function sync() {
      const saved = readChoice()
      analytics.setConsent(saved)
      analytics.trackPageView()
      analytics.flushNavigation()
      setChoice(saved)
      setOpen(saved === null)
    }
    function syncTabs(event) {
      if (event.key === consentKey || event.key === null) sync()
    }
    function trackNavigation(event) {
      const link = event.target instanceof Element ? event.target.closest('a[href]') : null
      if (!link || link.origin !== location.origin) return
      const route = link.pathname.slice(base.length).replace(/^\/(?:en|zh)(?=\/)/,'')
      const toLanguage = link.hreflang && link.hreflang !== document.documentElement.lang ? link.hreflang : undefined
      const name = toLanguage ? 'language_switch' : {'/projects/':'project_click','/films/':'ai_film_click'}[route]
      if (!name) return
      const sameTab = !event.defaultPrevented && event.button===0 &&
        !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey &&
        (!link.target || link.target==='_self') && !link.hasAttribute('download')
      if (sameTab) analytics.trackNavigation(name,link.pathname,toLanguage)
      else analytics.track(name,toLanguage)
    }
    sync()
    setReady(true)
    window.addEventListener('storage',syncTabs)
    window.addEventListener('pageshow',sync)
    document.addEventListener('click',trackNavigation,true)
    return ()=>{
      window.removeEventListener('storage',syncTabs)
      window.removeEventListener('pageshow',sync)
      document.removeEventListener('click',trackNavigation,true)
    }
  },[pathname])

  function select(next) {
    try { localStorage.setItem(consentKey,next) } catch {}
    analyticsForPage().setConsent(next)
    setChoice(next)
    setOpen(false)
    if (openedFromSettings.current) settings.current?.focus({preventScroll:true})
    openedFromSettings.current = false
  }

  if (!ready) return null
  return <>
    <Button ref={settings} className="analytics-settings" type="button" aria-expanded={open}
      aria-controls="analytics-preferences" onClick={()=>{
        openedFromSettings.current = !open
        if (!open) requestAnimationFrame(()=>heading.current?.focus({preventScroll:true}))
        setOpen(!open)
      }}>{copy.settings}</Button>
    <section id="analytics-preferences" className="analytics-preferences" hidden={!open} aria-labelledby="analytics-title">
      <h2 id="analytics-title" tabIndex={-1} ref={heading}>{copy.title}</h2>
      <p>{copy.description}</p>
      <div>
        <Button className="secondary" variant="outlined" aria-pressed={choice==='denied'} type="button" onClick={()=>select('denied')}>{copy.decline}</Button>
        <Button className="secondary" variant="outlined" aria-pressed={choice==='granted'} type="button" onClick={()=>select('granted')}>{copy.accept}</Button>
      </div>
    </section>
  </>
}
