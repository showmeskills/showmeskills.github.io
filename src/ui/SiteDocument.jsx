import '@fontsource-variable/manrope'
import '@phosphor-icons/web/regular'
import '../styles/site.css'
import '../styles/studio.css'
import ChristmasScene from '../themes/christmas/ChristmasScene'
import christmasTheme from '../themes/christmas/manifest.json'
import siteTheme from '../content/site-theme.json'
import {base,localized} from '@/site.mjs'
import {dictionary,locales} from '@/i18n/dictionaries.mjs'
import SiteHeader from './SiteHeader'
import Analytics from './Analytics'
import {PwaBoot} from './Pwa'
import {ContactSurface} from './Contact'
import TaliaLauncher from './TaliaLauncher'
import assistant from '../i18n/contact-assistant.json'
import {automaticTheme,readThemePreference} from './theme.mjs'
const themeInit=`document.documentElement.dataset.theme=(${readThemePreference.toString()})()??(${automaticTheme.toString()})()`
const themeCanvas=`
  :root{--day-bg:#f5f3ed;--night-bg:#141319;--bg:var(--day-bg);background:var(--bg)}
  :root[data-preset=christmas]{--day-bg:${christmasTheme.canvas.light};--night-bg:${christmasTheme.canvas.dark}}
  :root[data-theme=dark]{--bg:var(--night-bg)}
  @media(prefers-color-scheme:dark){:root:not([data-theme]){--bg:var(--night-bg)}}
`
export default function SiteDocument({locale,page='/',children}) {
  const copy=dictionary(locale)
  const {site,nav,analytics,contact}=copy
  const languages=Object.entries(locales).map(([id,{tag,short,label}])=>({id,tag,short,label}))
  return <html lang={locales[locale].tag} data-preset={siteTheme.preset} suppressHydrationWarning>
    <head>
      <style>{themeCanvas}</style>
      <script dangerouslySetInnerHTML={{__html:themeInit}} />
    </head>
    <body>
      <a className="skip" href="#main">{site.skip}</a>
      <SiteHeader base={base} locale={locale} page={page} site={site} nav={nav} languages={languages} />
      <main id="main">
        {siteTheme.preset===christmasTheme.id&&<ChristmasScene />}
        {children}
      </main>
      <footer className="shell footer"><span>{site.name} · {site.location}</span><a href={base+localized('/privacy/',locale)}>{nav.privacy}</a><Analytics copy={analytics} /></footer>
      <PwaBoot base={base} />
      {page!=='/contact/'&&<TaliaLauncher label={contact.askAI} title={assistant.widgetTitle}
        closeLabel={site.close} loading={contact.widgetLoading} unavailable={copy.contactStatus.aiUnavailable} offline={site.offlineTitle}
        contactPath={localized('/contact/',locale)} contactLabel={nav.contact}>
        <ContactSurface copy={copy} chatOnly />
      </TaliaLauncher>}
      <div className="site-toast" id="site-toast">
        <i className="ph" aria-hidden="true" hidden />
        <p role="status" aria-atomic="true"></p>
        <button type="button" aria-label={site.close} hidden><i className="ph ph-x" aria-hidden="true" /></button>
      </div>
    </body>
  </html>
}
