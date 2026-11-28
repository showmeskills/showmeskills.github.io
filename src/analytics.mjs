const measurementId = 'G-2KGFTBPQE0'
const officialOrigin = 'https://showmeskills.github.io'
export const consentKey = 'terry-analytics-consent'
const pendingProjectKey = 'terry-pending-project-click'
const pendingProjectLifetime = 60_000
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
const consentGranted = {...consentDefaults, analytics_storage: 'granted'}

export function createAnalytics(browser, document) {
  const disabledKey = 'ga-disable-'+measurementId
  let consent = 'denied'
  let initialized = false
  let pageViewed = false

  function tag() {
    browser.dataLayer.push(arguments)
  }

  function track(name, toLanguage, sourcePage) {
    if (consent === 'denied' || !initialized || !events.has(name)) return
    const siteLanguage = document.documentElement.lang === 'zh-Hans' ? 'zh-Hans' : 'en'
    const params = {site_language: siteLanguage}
    if (name === 'language_switch' && ['en', 'zh-Hans'].includes(toLanguage)) {
      params.to_language = toLanguage
    }
    if (sourcePage) {
      params.page_location = sourcePage.location
      params.page_title = sourcePage.title
    }
    tag('event', name, params)
  }

  function pageLocation() {
    return document.querySelector('link[rel="canonical"]')?.href || officialOrigin+'/'
  }

  function trackProjectNavigation(destination) {
    if (consent === 'denied' || !initialized) return
    // Let the destination send the event after the original document unloads.
    try {
      browser.sessionStorage.setItem(pendingProjectKey, JSON.stringify({
        destination,
        expires: Date.now()+pendingProjectLifetime,
        location: pageLocation(),
        title: document.title,
      }))
    } catch {
      track('project_click')
    }
  }

  function flushProjectNavigation() {
    if (browser.location.origin !== officialOrigin) return
    let pending
    try {
      const raw = browser.sessionStorage.getItem(pendingProjectKey)
      if (!raw) return
      browser.sessionStorage.removeItem(pendingProjectKey)
      pending = JSON.parse(raw)
    } catch {
      return
    }
    if (pending?.destination===browser.location.pathname && pending.expires>Date.now()) {
      track('project_click', undefined, pending)
    }
  }

  function setConsent(choice) {
    if (browser.location.origin !== officialOrigin || choice === consent) return
    if (choice === 'default' && initialized) {
      // An explicit Google consent update can't be reset to regional defaults in place.
      browser.location.reload()
      return
    }
    consent = choice
    browser[disabledKey] = consent === 'denied'
    if (consent === 'denied') {
      if (initialized) tag('consent', 'update', consentDefaults)
      for (const name of ['_ga', '_ga_'+measurementId.slice(2)]) {
        document.cookie = name+'=; Max-Age=0; Path=/; Secure; SameSite=Lax'
      }
      return
    }
    if (!initialized) {
      browser.dataLayer ??= []
      tag('consent', 'default', consentDefaults)
      tag('consent', 'default', {...consentGranted, region: ['AU']})
      if (consent === 'granted') tag('consent', 'update', consentGranted)
      tag('js', new Date())
      tag('config', measurementId, {
        send_page_view: false,
        allow_google_signals: false,
        allow_ad_personalization_signals: false,
        cookie_domain: 'none',
        page_location: pageLocation(),
        page_referrer: '',
      })
      const script = document.createElement('script')
      script.async = true
      script.src = 'https://www.googletagmanager.com/gtag/js?id='+measurementId
      document.head.append(script)
      initialized = true
    } else {
      tag('consent', 'update', consentGranted)
    }
    if (!pageViewed) {
      track('page_view')
      pageViewed = true
    }
  }

  return {setConsent, track, trackProjectNavigation, flushProjectNavigation}
}

let analytics
export function analyticsForPage() {
  return analytics ??= createAnalytics(window, document)
}

export function track(name) {
  analyticsForPage().track(name)
}
