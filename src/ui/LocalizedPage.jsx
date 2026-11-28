import {notFound} from 'next/navigation'
import {base,absolute,localized,metadataFor} from '@/site.mjs'
import {dictionary,locales,pagePath} from '@/i18n/dictionaries.mjs'
import {publicProfile} from '@/content/profile.mjs'
import Contact from './Contact'
import Home from './Home'

const projectStack={
  cms:'Next.js · Sitecore XM Cloud · ASP.NET Core',
  frontend:'React · Angular · single-spa',
  support:'Node.js · SSE · Redis',
}
const prosePages=new Set(['about','privacy'])

export function staticPageParams(){
  const {pages,articles}=dictionary('en')
  const paths=['/',...Object.keys(pages).map(page=>'/'+page+'/'),...Object.keys(articles).map(slug=>'/writing/'+slug+'/')]
  const localizedPaths=Object.keys(locales).flatMap(locale=>paths.map(path=>localized(path,locale)))
  return [...localizedPaths,'/en/'].map(path=>({segments:path.split('/').filter(Boolean)}))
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
  const searchTitle=page?(pageCopy?.seoTitle??title)+' | '+copy.site.name:title
  return metadataFor(path,locale,searchTitle,pageCopy?.seoDescription??description,['privacy','contact'].includes(page))
}

export function LocalizedPage({locale,segments}){
  const {page,post,path,copy,title,description}=pageContent(locale,segments)
  const url=route=>base+localized(route,locale)
  if(!page)return <Home locale={locale} copy={copy}/>
  if(page==='contact')return <Contact copy={copy}/>
  if(post){
    const schema={'@context':'https://schema.org','@type':'BlogPosting',headline:title,description,inLanguage:locales[locale].tag,author:{'@type':'Person',name:copy.site.name,url:absolute(localized('/about/',locale))},mainEntityOfPage:absolute(localized(path,locale))}
    return <article className="shell page prose">
      <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(schema).replace(/</g,'\\u003c')}}/>
      <a className="text-link" href={url('/writing/')}>{copy.site.allWriting}</a>
      <h1>{title}</h1><p className="lead">{description}</p>
      {post.sections.map(([heading,body])=><section key={heading}><h2>{heading}</h2><p>{body}</p></section>)}
    </article>
  }
  return <section className={'shell page'+(prosePages.has(page)?' prose':'')}>
    <h1>{title}</h1><p className="lead">{description}</p>
    {page==='writing'&&<div className="entries">{Object.entries(copy.articles).map(([slug,item])=><article key={slug}>
      <small>{item.tag}</small><h2><a href={url('/writing/'+slug+'/')}>{item.title}</a></h2><p>{item.intro}</p>
    </article>)}</div>}
    {page==='projects'&&<div className="entries">{Object.entries(copy.projects).map(([key,item])=><article key={key}>
      <small>{projectStack[key]}</small><h2>{item.title}</h2><p>{item.body}</p>
    </article>)}</div>}
    {page==='films'&&<><figure className="film"><img src={base+'/film.webp'} alt={copy.film.alt} width="1100" height="733"/><figcaption>{copy.film.caption}</figcaption></figure>
      <div className="prose"><h2>{copy.home.filmTitle}</h2><p>{copy.film.body}</p><p>{copy.film.status}</p></div></>}
    {page==='about'&&<><p>{copy.about.body}</p><h2>{copy.about.skillsTitle}</h2><p>{publicProfile.skills.join(' · ')}</p>
      <h2>{copy.about.experienceTitle}</h2><ul>{copy.about.work.map(item=><li key={item}>{item}</li>)}</ul></>}
    {page==='privacy'&&<><p>{copy.privacy.chat}</p><p>{copy.privacy.messages}</p><p>{copy.privacy.analytics}</p><p>{copy.privacy.preview}</p></>}
  </section>
}
