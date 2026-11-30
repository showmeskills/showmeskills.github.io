'use client'
import Button from '@mui/material/Button'

import {useEffect,useRef,useState} from 'react'
import {filmLanguageChange,matchingFilmTime} from '@/content/film-timeline.mjs'

const soundPreference='terry-film-sound'
const progressPreference='terry-film-progress'

function readPreference(key){
  try{
    const saved=localStorage.getItem(key)
    if(saved!==null)return saved
  }catch{}
  try{return sessionStorage.getItem(key)}catch{return null}
}

function savePreference(key,value){
  try{localStorage.setItem(key,value);return}catch{}
  try{sessionStorage.setItem(key,value)}catch{}
}

function saveFilmPosition(locale,seconds){
  savePreference(progressPreference,JSON.stringify({locale,seconds}))
}

export default function FilmPlayer({locale,src,poster,captions,label,enableSoundLabel,restartLabel}){
  const videoRef=useRef(null)
  const lastSilent=useRef(true)
  const [silent,setSilent]=useState(true)

  useEffect(()=>{
    const video=videoRef.current
    let lastSavedTime=0
    let playbackAttempt=0

    function savePosition(){
      const seconds=video.ended?0:video.currentTime
      if(video.readyState===0||!Number.isFinite(seconds)||seconds===lastSavedTime)return
      saveFilmPosition(locale,seconds)
      lastSavedTime=seconds
    }

    function saveAsPlaybackAdvances(){
      if(Math.abs(video.currentTime-lastSavedTime)>=2)savePosition()
    }

    function saveWhenHidden(){
      if(document.hidden)savePosition()
    }

    function restorePlayback(){
      const attempt=++playbackAttempt
      try{
        const saved=JSON.parse(readPreference(progressPreference))
        const seconds=matchingFilmTime(saved?.seconds,saved?.locale,locale)
        if(seconds!==null){
          video.currentTime=seconds
          lastSavedTime=seconds
        }
      }catch{}

      const sound=readPreference(soundPreference)
      if(sound==='off'||sound==='on')savePreference(soundPreference,sound)
      const startSilent=sound==='off'
      lastSilent.current=startSilent
      video.muted=startSilent
      if(startSilent)setSilent(true)
      if(window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
      video.play().then(()=>{
        if(attempt===playbackAttempt)setSilent(lastSilent.current)
      }).catch(error=>{
        if(attempt!==playbackAttempt||lastSilent.current||error.name!=='NotAllowedError')return
        // An autoplay rejection affects this playback, not the saved sound choice.
        lastSilent.current=true
        video.muted=true
        setSilent(true)
        video.play().catch(()=>{})
      })
    }

    function restoreFromHistory(event){
      if(event.persisted)restorePlayback()
    }

    restorePlayback()
    for(const event of ['pause','seeked','ended'])video.addEventListener(event,savePosition)
    video.addEventListener('timeupdate',saveAsPlaybackAdvances)
    document.addEventListener('visibilitychange',saveWhenHidden)
    window.addEventListener(filmLanguageChange,savePosition)
    window.addEventListener('pagehide',savePosition)
    window.addEventListener('pageshow',restoreFromHistory)
    return ()=>{
      playbackAttempt++
      for(const event of ['pause','seeked','ended'])video.removeEventListener(event,savePosition)
      video.removeEventListener('timeupdate',saveAsPlaybackAdvances)
      document.removeEventListener('visibilitychange',saveWhenHidden)
      window.removeEventListener(filmLanguageChange,savePosition)
      window.removeEventListener('pagehide',savePosition)
      window.removeEventListener('pageshow',restoreFromHistory)
    }
  },[locale])

  function syncSound(video){
    const nextSilent=video.muted||video.volume===0
    if(lastSilent.current===nextSilent)return
    lastSilent.current=nextSilent
    setSilent(nextSilent)
    savePreference(soundPreference,nextSilent?'off':'on')
  }

  function enableSound(event){
    const video=videoRef.current
    if(video.volume===0)video.volume=1
    video.muted=false
    syncSound(video)
    if(document.activeElement===event.currentTarget)video.focus({preventScroll:true})
    if(video.paused)video.play().catch(()=>{})
  }

  function restart(){
    const video=videoRef.current
    video.currentTime=0
    saveFilmPosition(locale,0)
    if(video.paused)video.play().catch(()=>{})
  }

  return <div className="film-player">
    <video ref={videoRef} controls muted playsInline width="1280" height="720"
      poster={poster} aria-label={label}
      onVolumeChange={({currentTarget})=>syncSound(currentTarget)}>
      <source src={src} type="video/mp4" />
      <track kind="captions" src={captions} srcLang={locale==='zh'?'zh-Hans':locale}
        label={locale==='zh'?'简体中文':'English'} />
      <a href={src}>{label}</a>
    </video>
    <div className="film-actions">
      <Button type="button" className="button film-restart" variant="contained" onClick={restart}>
        <i className="ph ph-arrow-counter-clockwise" aria-hidden="true" />{restartLabel}
      </Button>
      {silent&&<Button type="button" className="button film-sound" variant="contained" onClick={enableSound}>
        <i className="ph ph-speaker-high" aria-hidden="true" />{enableSoundLabel}
      </Button>}
    </div>
  </div>
}
