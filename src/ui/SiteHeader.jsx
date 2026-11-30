'use client'
import {useEffect,useState,useRef} from 'react'
import {localized} from '@/site.mjs'
import {filmLanguageChange} from '@/content/film-timeline.mjs'
import {InstallButton} from './Pwa'
import {automaticTheme,readThemePreference} from './theme.mjs'
const routes=[['writing','article'],['projects','stack'],['films','film-slate'],['about','user'],['contact','envelope']]
export default function SiteHeader({base,locale,page,site,nav,languages}) {
  const [preference,setPreference]=useState(undefined)
  const [timedTheme,setTimedTheme]=useState('light')
  const [menu,setMenu]=useState(false)
  const menuDialog=useRef(null)
  const languageDetails=useRef(null)
  const languageDialog=useRef(null)
  useEffect(()=>{
    const sync=()=>setTimedTheme(automaticTheme())
    setPreference(readThemePreference())
    sync()
    const timer=window.setInterval(sync,30000)
    document.addEventListener('visibilitychange',sync)
    return ()=>{
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange',sync)
    }
  },[])
  useEffect(()=>{
    if(preference!==undefined)document.documentElement.dataset.theme=preference??timedTheme
  },[preference,timedTheme])
  useEffect(()=>{
    const desktop=matchMedia('(min-width: 861px)')
    const closeOnDesktop=()=>{if(desktop.matches)menuDialog.current?.close()}
    desktop.addEventListener('change',closeOnDesktop)
    return ()=>desktop.removeEventListener('change',closeOnDesktop)
  },[])
  const current=preference??timedTheme
  const opposite=timedTheme==='light'?'dark':'light'
  const next=!preference?opposite:preference===opposite?timedTheme:null
  const themeLabel=site[next??'automaticTheme']
  function switchTheme(){
    try{
      if(next)localStorage.setItem('terry-theme',next)
      else localStorage.removeItem('terry-theme')
    }catch{}
    setPreference(next)
  }
  const activeLanguage=languages.find(language=>language.id===locale)
  function languageOptions(){
    return languages.map(({id,label,tag})=>{
      const active=id===locale
      const href=base+localized(page,id)
      return <a key={id} href={href} lang={tag} hrefLang={tag} aria-current={active?'true':undefined}
        onClick={page==='/films/'&&!active?event=>{
          if(event.defaultPrevented||event.button!==0||event.altKey||event.ctrlKey||event.metaKey||event.shiftKey)return
          window.dispatchEvent(new Event(filmLanguageChange))
        }:undefined}>
        <span>{label}</span>{active&&<i className="ph ph-check" aria-hidden="true" />}
      </a>
    })
  }
  useEffect(()=>{
    const close=e=>{
      const details=languageDetails.current
      if(details?.open && !details.contains(e.target))details.open=false
    }
    document.addEventListener('pointerdown',close)
    return ()=>document.removeEventListener('pointerdown',close)
  },[])
  function navigationContents() {
    return <>
      {routes.map(([id,icon])=>{
        const route='/'+id+'/'
        return <a key={id} href={base+localized(route,locale)} aria-current={page.startsWith(route)?'page':undefined}><i className={'ph ph-'+icon} aria-hidden="true" />{nav[id]}</a>
      })}
    </>
  }
  function openMenu() {
    menuDialog.current?.showModal()
    setMenu(true)
  }
  return <>
    <div className="masthead-band">
      <header className="masthead shell">
        <a className="studio-brand" href={base+localized('/',locale)}>
          <img src={base+'/icons/terry-mark.webp'} className="studio-logo" width="32" height="32" alt="" />
          <span>{site.name}</span>
        </a><span className="masthead-label">{site.studio}</span>
        <nav className="desktop-nav" id="primary-nav" aria-label={site.nav}>{navigationContents()}</nav>
        <div className="studio-controls">
          <details className="desktop-language" ref={languageDetails} onKeyDown={event=>{
            if(event.key==='Escape' && languageDetails.current.open){
              event.preventDefault()
              languageDetails.current.open=false
              languageDetails.current.querySelector('summary')?.focus()
            }
          }}>
            <summary aria-label={site.language} title={site.language}><i className="ph ph-globe" aria-hidden="true" />
              <span>{activeLanguage.short}</span><i className="ph ph-caret-down" aria-hidden="true" /></summary>
            <div className="language-options" aria-label={site.language}>{languageOptions()}</div>
          </details>
          <button className="header-action mobile-language" type="button" aria-label={site.language}
            aria-haspopup="dialog" onClick={()=>languageDialog.current?.showModal()}>
            <i className="ph ph-globe" aria-hidden="true" /><span>{activeLanguage.short}</span>
          </button>
          <button className="header-action theme-action" type="button" id="theme" aria-label={themeLabel}
            title={themeLabel} onClick={switchTheme}>
            <i aria-hidden="true" className={'ph ph-'+(current==='dark'?'moon':'sun')} /><span>{site.theme}</span>
          </button>
          <InstallButton label={site.install} />
          <button className="header-action studio-menu" type="button" id="menu" aria-controls="mobile-nav"
            aria-haspopup="dialog" aria-expanded={menu} aria-label={site.menu} onClick={openMenu}>
            <i aria-hidden="true" className="ph ph-list" />
          </button>
        </div>
      </header>
    </div>
    <dialog id="mobile-nav" className="mobile-drawer" ref={menuDialog} aria-labelledby="drawer-title"
      onClose={()=>setMenu(false)} onClick={event=>{
        if(event.target===event.currentTarget)event.currentTarget.close()
      }}>
      <div className="drawer-panel">
        <div className="drawer-heading">
          <h2 id="drawer-title">{site.menu}</h2>
          <button className="icon" type="button" aria-label={site.close} onClick={()=>menuDialog.current?.close()}><i className="ph ph-x" aria-hidden="true" /></button>
        </div>
        <nav className="drawer-nav" aria-label={site.nav}>{navigationContents()}</nav>
      </div>
    </dialog>
    <dialog className="language-dialog" ref={languageDialog} aria-labelledby="language-title" onClick={event=>{
      if(event.target===event.currentTarget)event.currentTarget.close()
    }}>
      <section>
        <div className="language-dialog-header"><h2 id="language-title">{site.chooseLanguage}</h2><button className="icon" type="button" aria-label={site.close} onClick={()=>languageDialog.current?.close()}><i className="ph ph-x" aria-hidden="true" /></button></div>
        <div className="language-options">{languageOptions()}</div>
      </section>
    </dialog>
  </>
}
