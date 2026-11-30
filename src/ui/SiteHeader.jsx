'use client'

import {useEffect,useState} from 'react'
import Box from '@mui/material/Box'
import Dialog from '@mui/material/Dialog'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import Drawer from '@mui/material/Drawer'
import IconButton from '@mui/material/IconButton'
import Menu from '@mui/material/Menu'
import MenuItem from '@mui/material/MenuItem'
import {localized} from '@/site.mjs'
import {filmLanguageChange} from '@/content/film-timeline.mjs'
import SiteLink from './SiteLink'
import {InstallButton} from './Pwa'
import {automaticTheme,readThemePreference} from './theme.mjs'

const routes=[['writing','article'],['projects','stack'],['films','film-slate'],['about','user'],['contact','envelope']]

export default function SiteHeader({base,locale,page,site,nav,languages}) {
  const [preference,setPreference]=useState(undefined)
  const [timedTheme,setTimedTheme]=useState('light')
  const [menu,setMenu]=useState(false)
  const [language,setLanguage]=useState(null)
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
    document.documentElement.lang=languages.find(item=>item.id===locale).tag
  },[locale,languages])

  const current=preference??timedTheme
  const opposite=timedTheme==='light'?'dark':'light'
  const next=!preference?opposite:preference===opposite?timedTheme:null
  const themeLabel=site[next??'automaticTheme']
  const activeLanguage=languages.find(item=>item.id===locale)

  function switchTheme(){
    try{
      if(next)localStorage.setItem('terry-theme',next)
      else localStorage.removeItem('terry-theme')
    }catch{}
    setPreference(next)
  }

  const navigation=routes.map(([id,icon])=>{
    const route='/'+id+'/'
    return <SiteLink key={id} href={base+localized(route,locale)} onNavigate={()=>setMenu(false)}
      aria-current={page.startsWith(route)?'page':undefined}><i className={'ph ph-'+icon} aria-hidden="true" />{nav[id]}</SiteLink>
  })
  const languageItems=languages.map(({id,label,tag})=>
    <MenuItem key={id} component={SiteLink} href={base+localized(page,id)} lang={tag} hrefLang={tag}
      selected={id===locale} aria-current={id===locale?'true':undefined} onNavigate={()=>{
        if(page==='/films/'&&id!==locale) window.dispatchEvent(new Event(filmLanguageChange))
        setLanguage(null)
      }}>{label}</MenuItem>
  )

  return <>
    <div className="masthead-band">
      <Box component="header" className="masthead shell">
        <SiteLink className="studio-brand" href={base+localized('/',locale)}>
          <img src={base+'/icons/terry-mark.webp'} className="studio-logo" width="32" height="32" alt="" />
          <span>{site.name}</span>
        </SiteLink><span className="masthead-label">{site.studio}</span>
        <nav className="desktop-nav" id="primary-nav" aria-label={site.nav}>{navigation}</nav>
        <div className="studio-controls">
          <IconButton className="header-action desktop-language" aria-label={activeLanguage.short+' · '+site.language}
            aria-haspopup="menu" aria-expanded={!!language&&language!=='mobile'} title={site.language}
            onClick={event=>setLanguage(event.currentTarget)}>
            <i className="ph ph-globe" aria-hidden="true" /><span>{activeLanguage.short}</span>
            <i className="ph ph-caret-down" aria-hidden="true" />
          </IconButton>
          <IconButton className="header-action mobile-language" aria-label={activeLanguage.short+' · '+site.language}
            aria-haspopup="dialog" onClick={()=>setLanguage('mobile')}>
            <i className="ph ph-globe" aria-hidden="true" /><span>{activeLanguage.short}</span>
          </IconButton>
          <IconButton className="header-action theme-action" id="theme" aria-label={site.theme+' · '+themeLabel}
            title={themeLabel} onClick={switchTheme}>
            <i aria-hidden="true" className={'ph ph-'+(current==='dark'?'moon':'sun')} /><span>{site.theme}</span>
          </IconButton>
          <InstallButton label={site.install} />
          <IconButton className="header-action studio-menu" id="menu" aria-controls="mobile-nav"
            aria-haspopup="dialog" aria-expanded={menu} aria-label={site.menu} onClick={()=>setMenu(true)}>
            <i aria-hidden="true" className="ph ph-list" />
          </IconButton>
        </div>
      </Box>
    </div>
    <Drawer open={menu} onClose={()=>setMenu(false)}
      slotProps={{paper:{id:'mobile-nav',role:'dialog','aria-modal':true,'aria-labelledby':'drawer-title',sx:{width:'min(84vw,328px)'}}}}>
      <div className="drawer-panel">
        <div className="drawer-heading">
          <h2 id="drawer-title">{site.menu}</h2>
          <IconButton aria-label={site.close} onClick={()=>setMenu(false)}><i className="ph ph-x" aria-hidden="true" /></IconButton>
        </div>
        <nav className="drawer-nav" aria-label={site.nav}>{navigation}</nav>
      </div>
    </Drawer>
    <Menu open={!!language&&language!=='mobile'} anchorEl={language==='mobile'?null:language}
      onClose={()=>setLanguage(null)} slotProps={{list:{'aria-label':site.language}}}>{languageItems}</Menu>
    <Dialog open={language==='mobile'} onClose={()=>setLanguage(null)} maxWidth="xs" fullWidth
      aria-labelledby="language-title">
      <DialogTitle id="language-title">{site.chooseLanguage}</DialogTitle>
      <DialogContent>{languageItems}</DialogContent>
    </Dialog>
  </>
}
