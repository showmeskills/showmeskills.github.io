import '@fontsource-variable/manrope'
import '@phosphor-icons/web/regular'
import '../styles/site.css'
import '../styles/studio.css'
import {base,localized} from '@/site.mjs'
import {dictionary,locales} from '@/i18n/dictionaries.mjs'
import SiteHeader from './SiteHeader'
import Analytics from './Analytics'
import {PwaBoot} from './Pwa'
import {automaticTheme,readThemePreference} from './theme.mjs'
const themeInit=`document.documentElement.dataset.theme=(${readThemePreference.toString()})()??(${automaticTheme.toString()})()`
const themeCanvas=`
  :root{--day-bg:#f5f3ed;--night-bg:#0b1216;--bg:var(--day-bg);background:var(--bg)}
  :root[data-theme=dark]{--bg:var(--night-bg)}
  @media(prefers-color-scheme:dark){:root:not([data-theme]){--bg:var(--night-bg)}}
`
export default function SiteDocument({locale,page='/',children}) {
  const {site,nav,analytics}=dictionary(locale)
  const languages=Object.entries(locales).map(([id,{tag,short,label}])=>({id,tag,short,label}))
  return <html lang={locales[locale].tag} suppressHydrationWarning>
    <head>
      <style>{themeCanvas}</style>
      <script dangerouslySetInnerHTML={{__html:themeInit}} />
    </head>
    <body>
      <a className="skip" href="#main">{site.skip}</a>
      <SiteHeader base={base} locale={locale} page={page} site={site} nav={nav} languages={languages} />
      <div className="studio-body">
        <main id="main">{children}</main>
        <footer className="shell footer"><span>{site.name} · {site.location}</span><a href={base+localized('/privacy/',locale)}>{nav.privacy}</a><Analytics copy={analytics} /></footer>
      </div>
      <PwaBoot base={base} />
      <div className="site-toast" id="site-toast">
        <i className="ph" aria-hidden="true" hidden />
        <p role="status" aria-atomic="true"></p>
        <button type="button" aria-label={site.close} hidden><i className="ph ph-x" aria-hidden="true" /></button>
      </div>
    </body>
  </html>
}
