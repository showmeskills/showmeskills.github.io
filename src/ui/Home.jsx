import {base,localized} from '@/site.mjs'
export default function Home({locale,copy}) {
  const link=path=>base+localized(path,locale)
  const {home,nav,articles}=copy
  return <>
    <section className="studio-hero">
      <img src={base+'/architecture.webp'} alt="" fetchPriority="high" width="1600" height="1067"/>
      <div className="studio-hero-copy">
        <span className="mark" />
        <h1>{home.headline}</h1>
        <p>{home.intro}</p>
        <a className="button" href={link('/projects/')}>{home.explore} <i aria-hidden="true" className="ph ph-arrow-right" /></a>
      </div>
    </section>
    <div className="studio-grid">
      <a href={link('/projects/')} className="studio-feature project-feature">
        <img src={base+'/project.webp'} alt="" width="1200" height="800"/>
        <div><small>{home.featured}</small><h2>{home.projectTitle}</h2><p>{home.projectIntro}</p><span>{home.viewProject} <i aria-hidden="true" className="ph ph-arrow-right" /></span></div>
      </a>
      <a href={link('/films/')} className="studio-feature film-feature">
        <img src={base+'/film.webp'} alt="" width="1100" height="733"/>
        <div><small>{home.filmLabel}</small><h2>{home.filmTitle}</h2><p>{home.filmIntro}</p></div>
      </a>
      <section className="studio-writing" aria-label={nav.writing}>
        <h2><a href={link('/writing/')}>{nav.writing}</a></h2>
        {Object.entries(articles).map(([slug,post])=><a key={slug} href={link('/writing/'+slug+'/')}><i aria-hidden="true" className="ph ph-arrow-up-right"/>{post.title}</a>)}
      </section>
      <section className="studio-contact"><div><h2>{home.contactTitle}</h2><p>{home.contactIntro}</p></div><a className="button" href={link('/contact/')}>{home.contactAction} <i aria-hidden="true" className="ph ph-arrow-right" /></a></section>
    </div>
  </>
}
