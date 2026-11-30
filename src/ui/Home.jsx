import {base, localized} from '@/site.mjs'
import {featuredProjects} from '@/content/projects.mjs'
import HomeCarousel from './HomeCarousel'

const productReferences = [
  {key: 'pgsoft', name: 'PG SOFT', href: 'https://www.pgsoft.com/en/', width: 1001, height: 422},
  {key: 'pkgame', name: 'PK.GAME', href: 'https://pkgames.co/en', width: 493, height: 208},
]

export default function Home({locale, copy}) {
  const link = path => base + localized(path, locale)
  const {home, nav, articles, projects, igaming} = copy
  const slides = Object.entries(featuredProjects).map(([key, project]) => ({
    title: projects[key].title,
    ...projects[key].showcase,
    ...project,
    href: link('/projects/') + '#project-' + key,
  }))

  return <div className="shell home-page">
    <HomeCarousel slides={slides} copy={home} locale={locale} />
    <section className="home-intro">
      <h1>{home.headline}</h1>
      <p>{home.byline}</p>
    </section>
    <section className="home-writing" aria-labelledby="home-writing-title">
      <h2 id="home-writing-title"><a href={link('/writing/')}>{nav.writing}</a></h2>
      <ul>
        {Object.entries(articles).map(([slug, post])=><li key={slug}>
          <a href={link('/writing/' + slug + '/')}>
            <span className="writing-tag">{post.tag}</span>
            <div><strong>{post.title}</strong><p>{post.intro}</p></div>
            <i aria-hidden="true" className="ph ph-arrow-up-right" />
          </a>
        </li>)}
      </ul>
    </section>
    <section id="sponsorship" className="home-sponsorship" aria-labelledby="home-sponsorship-title">
      <div>
        <h2 id="home-sponsorship-title">{home.sponsorTitle}</h2>
        <p>{home.sponsorIntro}</p>
      </div>
      <div className="contact-actions">
        <a className="button" href={link('/contact/') + '?tab=message&category=recruitment'}>{copy.contact.recruitment}</a>
        <a className="secondary" href={link('/contact/') + '?tab=message&category=collaboration'}>{copy.contact.collaboration}</a>
      </div>
    </section>
    <section className="home-igaming" aria-labelledby="home-igaming-title">
      <h2 id="home-igaming-title">{igaming.heading}</h2>
      <ul>
        {productReferences.map(({key, name, href, width, height})=><li key={key}>
          <a className="product-reference" href={href} rel="noopener noreferrer" target="_blank">
            <img src={base + '/igaming/' + key + '.webp'} width={width} height={height}
              alt={igaming[key].alt} loading="lazy" decoding="async" />
            <div className="product-reference-label">
              <div><h3>{name}</h3><p>{igaming[key].description}</p></div>
              <i aria-hidden="true" className="ph ph-arrow-up-right" />
            </div>
          </a>
        </li>)}
      </ul>
    </section>
  </div>
}
