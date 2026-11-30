import SiteLink from './SiteLink'
import {notFound} from 'next/navigation'
import {base,absolute,localized,metadataFor,seoName} from '@/site.mjs'
import {dictionary,locales,pagePath} from '@/i18n/dictionaries.mjs'
import {projectCatalog} from '@/content/projects.mjs'
import Contact from './Contact'
import FilmPlayer from './FilmPlayer'
import Home from './Home'
import ProjectSnapshots from './ProjectSnapshots'

export function staticPageParams(){
  const {pages,articles}=dictionary('en')
  const paths=['/',...Object.keys(pages).map(page=>'/'+page+'/'),...Object.keys(articles).map(slug=>'/writing/'+slug+'/')]
  const localizedPaths=Object.keys(locales).flatMap(locale=>paths.map(path=>localized(path,locale)))
  return [...localizedPaths,...paths].map(path=>({segments:path.split('/').filter(Boolean)}))
}

function pageContent(locale,segments){
  const [page,slug]=segments
  const copy=dictionary(locale)
  const path=pagePath(segments)
  if(!page)return {path,copy,title:copy.site.title,description:copy.site.description}
  if(!Object.hasOwn(copy.pages,page)||segments.length>2)notFound()
  const post=page==='writing'&&slug&&Object.hasOwn(copy.articles,slug)?copy.articles[slug]:null
  if(slug&&!post)notFound()
  const {title,description}=post?{title:post.title,description:post.intro}:copy.pages[page]
  return {page,post,path,copy,title,description}
}

export function localizedMetadata({locale,segments}){
  const {page,post,path,copy,title,description}=pageContent(locale,segments)
  const pageCopy=page&&!post?copy.pages[page]:undefined
  const searchTitle=page?(pageCopy?.seoTitle??title)+' | '+seoName:title
  return metadataFor(path,locale,searchTitle,pageCopy?.seoDescription??description,['privacy','contact'].includes(page))
}

export function LocalizedPage({locale,segments}){
  const {page,post,path,copy,title,description}=pageContent(locale,segments)
  const url=route=>base+localized(route,locale)
  if(!page)return <Home locale={locale} copy={copy}/>
  if(page==='contact')return <Contact copy={copy}/>
  if(post){
    const schema={'@context':'https://schema.org','@type':'BlogPosting',headline:title,description,inLanguage:locales[locale].tag,author:{'@type':'Person',name:seoName,url:absolute(localized('/about/',locale))},mainEntityOfPage:absolute(localized(path,locale))}
    return <article className="shell page">
      <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(schema).replace(/</g,'\\u003c')}}/>
      <div className="prose">
        <SiteLink className="text-link" href={url('/writing/')}>{copy.site.allWriting}</SiteLink>
        <h1>{title}</h1><p className="lead">{description}</p>
        {post.sections.map(([heading,body])=><section key={heading}><h2>{heading}</h2><p>{body}</p></section>)}
      </div>
    </article>
  }
  if(page==='about')return <section className="shell page">
    <div className="prose">
      <h1>{title}</h1><p className="lead">{description}</p>
      <p>{copy.about.body}</p>
      <h2>{copy.about.deliveryTitle}</h2>
      <ul>
        <li>{copy.about.concurrency}</li>
        <li>{copy.about.miniGames}</li>
        <li>{copy.about.payments}</li>
      </ul>
      <h2>{copy.about.experienceTitle}</h2>
      <ul>{copy.about.work.map(item=><li key={item}>{item}</li>)}</ul>
    </div>
  </section>
  const filmVideo=base+'/video/ai-in-everyday-work-'+locale+'.mp4'
  return <section className={'shell page'+(page==='privacy'?' prose':'')}>
    <h1>{title}</h1><p className="lead">{description}</p>
    {page==='writing'&&<div className="entries">{Object.entries(copy.articles).map(([slug,item])=><article key={slug}>
      <small>{item.tag}</small><h2><SiteLink href={url('/writing/'+slug+'/')}>{item.title}</SiteLink></h2><p>{item.intro}</p>
    </article>)}</div>}
    {page==='projects'&&<div className="entries">{Object.entries(copy.projects).map(([key,item])=>{
      const {stack,screens,links}=projectCatalog[key]
      return <article key={key} id={'project-'+key}>
        <small>{stack}</small><h2>{item.title}</h2><p>{item.body}</p>
        {item.sections&&<div className="prose">
          {item.sections.map(([heading,body])=><section key={heading}><h3>{heading}</h3><p>{body}</p></section>)}
          <ul className="project-case-links">
            {Object.entries(links).map(([kind,href])=><li key={kind}><SiteLink className="text-link" href={url(href)}>{item.links[kind]}</SiteLink></li>)}
          </ul>
        </div>}
        {screens&&<ProjectSnapshots screens={screens} labels={item.showcase.screenLabels}
          highlights={item.highlights} title={stack} locale={locale}/>}
      </article>
    })}</div>}
    {page==='films'&&<section className="film-talk" id="terry-talk" aria-labelledby="terry-talk-title">
        <h2 id="terry-talk-title">{copy.speech.title}</h2>
        <p className="prose">{copy.speech.description}</p>
        <FilmPlayer locale={locale} src={filmVideo} captions={base+'/video/ai-in-everyday-work-'+locale+'.vtt'} poster={base+'/video/ai-in-everyday-work-poster.webp'}
          label={copy.speech.playerLabel} enableSoundLabel={copy.speech.enableSoundLabel}
          restartLabel={copy.speech.restartLabel} />
        <details className="prose">
          <summary>{copy.speech.transcriptLabel}</summary>
          {copy.speech.transcript.map(paragraph=><p key={paragraph}>{paragraph}</p>)}
        </details>
    </section>}
    {page==='privacy'&&<><p>{copy.privacy.chat}</p><p>{copy.privacy.messages}</p><p>{copy.privacy.analytics}</p><p>{copy.privacy.preview}</p></>}
  </section>
}
