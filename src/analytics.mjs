const measurementId = 'G-2KGFTBPQE0'
const officialOrigin = 'https://showmeskills.github.io'
export const consentKey = 'terry-analytics-consent'
const events = new Set([
  'page_view', 'language_switch', 'project_click', 'ai_film_click',
  'chat_unlocked', 'ai_reply_received', 'message_submit_success',
])
const consentDefaults = {
  analytics_storage: 'denied',
  ad_storage: 'denied',
  ad_user_data: 'denied',
  ad_personalization: 'denied',
}

export function createAnalytics(browser, document) {
  const disabledKey = 'ga-disable-'+measurementId
  let consent = 'denied'
  let initialized = false
  let pageViewed = false

  function tag() {
    browser.dataLayer.push(arguments)
  }

  function track(name, toLanguage) {
    if (consent !== 'granted' || !initialized || !events.has(name)) return
    const siteLanguage = document.documentElement.lang === 'zh-Hans' ? 'zh-Hans' : 'en'
    const params = {site_language: siteLanguage}
    if (name === 'language_switch' && ['en', 'zh-Hans'].includes(toLanguage)) {
      params.to_language = toLanguage
    }
    tag('event', name, params)
  }

  function setConsent(choice) {
    if (browser.location.origin !== officialOrigin || choice === consent) return
    consent = choice === 'granted' ? 'granted' : 'denied'
    browser[disabledKey] = consent !== 'granted'
    if (consent === 'denied') {
      if (initialized) tag('consent', 'update', consentDefaults)
      for (const name of ['_ga', '_ga_'+measurementId.slice(2)]) {
        document.cookie = name+'=; Max-Age=0; Path=/; Secure; SameSite=Lax'
      }
      return
    }
    const granted = {...consentDefaults, analytics_storage: 'granted'}
    if (!initialized) {
      browser.dataLayer ??= []
      tag('consent', 'default', consentDefaults)
      tag('consent', 'update', granted)
      tag('js', new Date())
      tag('config', measurementId, {
        send_page_view: false,
        allow_google_signals: false,
        allow_ad_personalization_signals: false,
        cookie_domain: 'none',
        page_location: document.querySelector('link[rel="canonical"]')?.href || officialOrigin+'/',
        page_referrer: '',
      })
      const script = document.createElement('script')
      script.async = true
      script.src = 'https://www.googletagmanager.com/gtag/js?id='+measurementId
      document.head.append(script)
      initialized = true
    } else {
      tag('consent', 'update', granted)
    }
    if (!pageViewed) {
      track('page_view')
      pageViewed = true
    }
  }

  return {setConsent, track}
}

let analytics
export function analyticsForPage() {
  return analytics ??= createAnalytics(window, document)
}

export function track(name) {
  analyticsForPage().track(name)
}
