const measurementId = 'G-2KGFTBPQE0'
const officialOrigin = 'https://showmeskills.github.io'
export const consentKey = 'terry-analytics-consent'
// Keep the storage key for a project click already in flight during a release.
const pendingNavigationKey = 'terry-pending-project-click'
const pendingNavigationLifetime = 60_000
const navigationEvents = new Set(['language_switch', 'project_click', 'ai_film_click'])
const events = new Set([
  ...navigationEvents,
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
  let viewedPath

  function tag() {
    browser.dataLayer.push(arguments)
  }

  function pageLanguage() {
    return document.documentElement.lang === 'zh-Hans' ? 'zh-Hans' : 'en'
  }

  function track(name, toLanguage, sourcePage) {
    if (consent === 'denied' || !initialized || !events.has(name)) return
    const params = {site_language: sourcePage?.language ?? pageLanguage()}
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
    return new URL(browser.location.pathname,officialOrigin).href
  }

  function trackNavigation(name, destination, toLanguage) {
    if (consent === 'denied' || !initialized || !navigationEvents.has(name)) return
    // Let the destination send the event after the original document unloads.
    try {
      browser.sessionStorage.setItem(pendingNavigationKey, JSON.stringify({
        name,
        destination,
        toLanguage,
        expires: Date.now()+pendingNavigationLifetime,
        language: pageLanguage(),
        location: pageLocation(),
        title: document.title,
      }))
    } catch {
      track(name, toLanguage)
    }
  }

  function flushNavigation() {
    if (browser.location.origin !== officialOrigin) return
    let pending
    try {
      const raw = browser.sessionStorage.getItem(pendingNavigationKey)
      if (!raw) return
      browser.sessionStorage.removeItem(pendingNavigationKey)
      pending = JSON.parse(raw)
    } catch {
      return
    }
    const name = pending?.name ?? 'project_click'
    if (navigationEvents.has(name) && pending?.destination===browser.location.pathname && pending.expires>Date.now()) {
      track(name, pending.toLanguage, pending)
    }
  }

  function setConsent(choice) {
    const next = choice === 'granted' ? 'granted' : 'denied'
    if (browser.location.origin !== officialOrigin || next === consent) return
    consent = next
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
      // Apply this before the Google tag starts so automatic and manual page views cannot overlap.
      tag('set', {
        send_page_view: false,
        page_location: pageLocation(),
        page_referrer: '',
      })
      tag('consent', 'update', consentGranted)
      tag('js', new Date())
      tag('config', measurementId, {
        allow_google_signals: false,
        allow_ad_personalization_signals: false,
        cookie_domain: 'none',
      })
      const script = document.createElement('script')
      script.async = true
      script.src = 'https://www.googletagmanager.com/gtag/js?id='+measurementId
      document.head.append(script)
      initialized = true
      viewedPath=browser.location.pathname
      tag('event', 'page_view', {site_language: pageLanguage()})
    } else {
      tag('consent', 'update', consentGranted)
    }
  }

  function trackPageView() {
    const path=browser.location.pathname
    if (consent==='denied'||!initialized||viewedPath===path) return
    viewedPath=path
    tag('event','page_view',{site_language:pageLanguage(),page_location:pageLocation(),page_title:document.title})
  }

  return {setConsent, track, trackNavigation, flushNavigation, trackPageView}
}

let analytics
export function analyticsForPage() {
  return analytics ??= createAnalytics(window, document)
}

export function track(name) {
  analyticsForPage().track(name)
}
