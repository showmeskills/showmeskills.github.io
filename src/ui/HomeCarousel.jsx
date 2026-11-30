'use client'
import SiteLink from './SiteLink'
import Button from '@mui/material/Button'
import IconButton from '@mui/material/IconButton'
import {useRef, useState} from 'react'
import {adjacentSlide, swipeStep} from './carousel.mjs'
import ProjectSnapshots from './ProjectSnapshots'

export default function HomeCarousel({slides, copy, locale}) {
  const [active, setActive] = useState(0)
  const touch = useRef(null)
  const swiped = useRef(false)
  const slide = slides[active]

  function step(direction) {
    setActive(index => adjacentSlide(index, direction, slides.length))
  }

  function startSwipe(event) {
    swiped.current = false
    if (event.pointerType === 'touch' && event.isPrimary) {
      touch.current = {id: event.pointerId, x: event.clientX, y: event.clientY}
    }
  }

  function endSwipe(event) {
    const start = touch.current
    touch.current = null
    if (!start || start.id !== event.pointerId) return
    const direction = swipeStep(event.clientX - start.x, event.clientY - start.y)
    if (direction) {
      swiped.current = true
      step(direction)
    }
  }

  function handleKeys(event) {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault()
      step(event.key === 'ArrowLeft' ? -1 : 1)
    }
  }

  return <section className="home-carousel" aria-label={copy.carouselLabel} onKeyDown={handleKeys}>
    <div id="featured-slide" className="carousel-slide" onPointerDown={startSwipe}
      onPointerUp={endSwipe} onPointerCancel={()=>{touch.current = null}}
      onClickCapture={event=>{
        if (!swiped.current || event.detail === 0) return
        swiped.current = false
        event.preventDefault()
        event.stopPropagation()
      }}>
      {slide.screens ? <ProjectSnapshots screens={slide.screens} labels={slide.screenLabels} title={slide.stack} locale={locale} compact /> : <figure className="project-diagram">
        <figcaption>{slide.diagram}</figcaption>
        <ol>
          {slide.steps.map((label, index)=><li key={label}>
            <i className={'ph ph-' + slide.icons[index]} aria-hidden="true" />
            <span>{label}</span>
            {index < slide.steps.length - 1 && <i className="ph ph-arrow-right diagram-connector" aria-hidden="true" />}
          </li>)}
        </ol>
        <p>{slide.stack}</p>
      </figure>}
      <div className="carousel-copy">
        <h2>{slide.title}</h2>
        <p className="carousel-description">{slide.summary}</p>
        <Button component={SiteLink} variant="contained" href={slide.href}>{copy.viewProject} <i className="ph ph-arrow-up-right" aria-hidden="true" /></Button>
      </div>
    </div>
    <div className="carousel-controls">
      <div className="carousel-pickers">
        {slides.map((item, index)=><Button key={item.href} type="button" aria-pressed={active === index}
          aria-controls="featured-slide" onClick={()=>setActive(index)}>{item.title}</Button>)}
      </div>
      <IconButton className="carousel-arrow carousel-prev" type="button" aria-label={copy.previousSlide}
        aria-controls="featured-slide" onClick={()=>step(-1)}><i className="ph ph-arrow-left" aria-hidden="true" /></IconButton>
      <p className="carousel-count" role="status" aria-atomic="true">
        <span aria-hidden="true">{active + 1} / {slides.length}</span>
        <span className="visually-hidden">{slide.title}, {active + 1} / {slides.length}</span>
      </p>
      <IconButton className="carousel-arrow carousel-next" type="button" aria-label={copy.nextSlide}
        aria-controls="featured-slide" onClick={()=>step(1)}><i className="ph ph-arrow-right" aria-hidden="true" /></IconButton>
    </div>
  </section>
}
