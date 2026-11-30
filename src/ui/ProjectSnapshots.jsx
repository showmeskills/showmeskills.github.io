'use client'
import Button from '@mui/material/Button'
import {useRef, useState} from 'react'
import {base} from '@/site.mjs'

export default function ProjectSnapshots({screens, labels, highlights, title, locale, compact = false}) {
  const track = useRef(null)
  const [active, setActive] = useState(0)
  const frameRatio = Math.min(...screens.map(({width, height}) => width / height))
  return <section className={compact ? 'project-snapshots project-snapshots-compact' : 'project-snapshots'}
    aria-label={title} style={{'--snapshot-frame-ratio': frameRatio}}>
    {!compact && <h3>{title}</h3>}
    <ul ref={compact ? undefined : track}
      onScroll={compact ? undefined : event=>{
        const {scrollLeft, clientWidth} = event.currentTarget
        setActive(Math.max(0, Math.min(screens.length - 1, Math.round(scrollLeft / clientWidth))))
      }}>
      {screens.map(({id, width, height}) => {
        const label = labels[id]
        const src = base + '/with-u/' + id + (locale === 'en' ? '-en' : '') + '.webp'
        const image = <img src={src} alt={label} width={width} height={height}
          loading={compact ? undefined : 'lazy'} decoding="async" draggable={false} />
        return <li key={id}>{compact ? <div className="project-snapshot-frame">{image}</div> : <figure>
          <a className="project-snapshot-frame" href={src} target="_blank" rel="noopener">{image}</a>
          <figcaption>{highlights?.[id] ?? label}</figcaption>
        </figure>}</li>
      })}
    </ul>
    {!compact && <div className="project-snapshot-pagination">
      {screens.map(({id}, index)=><Button key={id} type="button" aria-label={labels[id]}
        aria-current={active === index ? 'true' : undefined}
        onClick={()=>track.current.scrollTo({left: index * track.current.clientWidth})}>
        <span aria-hidden="true" />
      </Button>)}
    </div>}
  </section>
}
