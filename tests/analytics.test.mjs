import assert from 'node:assert/strict'
import {test} from 'node:test'
import {createAnalytics} from '../src/analytics.mjs'

function setup(host = 'showmeskills.github.io', path = '/zh/contact/?email=secret#token', storage = new Map(), lang = 'zh-Hans') {
  const scripts = []
  const browser = {
    location: new URL('https://'+host+path),
    sessionStorage: {
      getItem: key => storage.get(key) ?? null,
      setItem: (key,value) => storage.set(key,value),
      removeItem: key => storage.delete(key),
    },
  }
  const document = {
    documentElement: {lang},
    title: 'Terry Yan',
    querySelector: () => ({href: browser.location.origin+browser.location.pathname}),
    createElement: () => ({}),
    head: {append: script => scripts.push(script)},
  }
  return {analytics: createAnalytics(browser, document), browser, scripts}
}

test('no saved choice keeps analytics off until explicitly allowed', () => {
  const {analytics, browser, scripts} = setup()
  analytics.setConsent(null)
  analytics.track('project_click')
  assert.equal(scripts.length, 0)
  assert.equal(browser.dataLayer, undefined)

  analytics.setConsent('granted')
  assert.equal(scripts.length, 1)
  assert.deepEqual(browser.dataLayer.filter(args => args[0]==='consent').map(args => [args[1], args[2]]), [
    ['default', {analytics_storage: 'denied', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied'}],
    ['update', {analytics_storage: 'granted', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied'}],
  ])
  analytics.setConsent(null)
  assert.equal(browser['ga-disable-G-2KGFTBPQE0'], true)
})

test('each consented document disables automatic page views before sending one explicit view', () => {
  for (const path of ['/?test=discard#discard', '/projects/?test=discard#discard']) {
    const {analytics, browser, scripts} = setup(undefined, path, undefined, 'en')
    analytics.setConsent('granted')
    analytics.setConsent('denied')
    analytics.setConsent('granted')
    analytics.track('page_view')

    assert.equal(scripts.length, 1)
    const configs = browser.dataLayer.filter(args => args[0]==='config')
    assert.equal(configs.length, 1)
    const page = browser.dataLayer.find(args => args[0]==='set')
    assert.equal(page?.[1].send_page_view, false)
    assert.ok(browser.dataLayer.indexOf(page)<browser.dataLayer.findIndex(args => args[0]==='js'))
    assert.equal(page[1].page_location, browser.location.origin+browser.location.pathname)
    const views = browser.dataLayer.filter(args => args[0]==='event' && args[1]==='page_view')
    assert.equal(views.length, 1)
    assert.deepEqual(views[0][2], {site_language: 'en'})
  }
})

test('an existing refusal prevents loading and withdrawal stops sending', () => {
  const {analytics, browser, scripts} = setup()
  analytics.track('message_submit_success')
  analytics.setConsent('denied')
  assert.equal(scripts.length, 0)
  assert.equal(browser.dataLayer, undefined)
  analytics.setConsent('granted')
  analytics.setConsent('granted')
  analytics.track('message_submit_success', 'private reply address')
  assert.equal(scripts.length, 1)
  assert.equal(browser.dataLayer.filter(args => args[0]==='event' && args[1]==='page_view').length, 1)
  const event = browser.dataLayer.find(args => args[1]==='message_submit_success')
  assert.deepEqual(event[2], {site_language: 'zh-Hans'})
  assert.doesNotMatch(JSON.stringify(browser.dataLayer), /secret|token|private/)
  analytics.setConsent('denied')
  const emitted = browser.dataLayer.length
  analytics.track('message_submit_success')
  assert.equal(browser.dataLayer.length, emitted)
  assert.equal(browser['ga-disable-G-2KGFTBPQE0'], true)
})

test('local preview cannot send production events and event names are allowlisted', () => {
  const {analytics, scripts} = setup('localhost')
  analytics.setConsent('granted')
  assert.equal(scripts.length, 0)
  const live = setup()
  live.analytics.setConsent('granted')
  live.analytics.track('arbitrary_payload')
  live.analytics.track('language_switch', 'en')
  const events = live.browser.dataLayer.filter(args => args[0]==='event')
  assert.deepEqual(events.map(args => args[1]), ['page_view', 'language_switch'])
  assert.deepEqual(events[1][2], {site_language: 'zh-Hans', to_language: 'en'})
})

test('same-tab project click survives unloading and is sent once from the destination', () => {
  const storage = new Map()
  const source = setup(undefined, undefined, storage)
  source.analytics.setConsent('granted')
  source.analytics.trackNavigation('project_click','/zh/projects/')
  assert.ok(!source.browser.dataLayer.some(args => args[1]==='project_click'))

  const destination = setup(undefined, '/zh/projects/', storage)
  destination.analytics.setConsent('granted')
  destination.analytics.flushNavigation()
  destination.analytics.flushNavigation()
  const clicks = destination.browser.dataLayer.filter(args => args[1]==='project_click')
  assert.equal(clicks.length,1)
  assert.deepEqual(clicks[0][2], {
    site_language: 'zh-Hans',
    page_location: 'https://showmeskills.github.io/zh/contact/',
    page_title: 'Terry Yan',
  })
  assert.equal(storage.size,0)
})

test('an opted-out destination discards pending navigation clicks', () => {
  const storage = new Map()
  const source = setup(undefined, '/zh/', storage)
  source.analytics.setConsent('granted')
  source.analytics.trackNavigation('project_click','/zh/projects/')
  const destination = setup(undefined, '/zh/projects/', storage)
  destination.analytics.setConsent('denied')
  destination.analytics.flushNavigation()
  assert.equal(storage.size,0)
  assert.equal(destination.browser.dataLayer,undefined)
})

test('film and language clicks survive same-tab navigation with source attribution', () => {
  for (const {name,path,toLanguage} of [
    {name:'ai_film_click',path:'/films/'},
    {name:'language_switch',path:'/zh/',toLanguage:'zh-Hans'},
  ]) {
    const storage = new Map()
    const source = setup(undefined, '/', storage, 'en')
    source.analytics.setConsent('granted')
    source.analytics.trackNavigation(name,path,toLanguage)
    assert.ok(!source.browser.dataLayer.some(args => args[1]===name))

    const target = setup(undefined, path, storage, toLanguage ?? 'en')
    target.analytics.setConsent('granted')
    target.analytics.flushNavigation()
    target.analytics.flushNavigation()
    const clicks = target.browser.dataLayer.filter(args => args[1]===name)
    assert.equal(clicks.length,1,name)
    assert.deepEqual(clicks[0][2], {
      site_language:'en',
      ...(toLanguage && {to_language:toLanguage}),
      page_location:'https://showmeskills.github.io/',
      page_title:'Terry Yan',
    })
    assert.equal(storage.size,0)
  }
})

test('client routes send one explicit page view and flush the source click without a reload', () => {
  const {analytics,browser}=setup(undefined,'/en/',undefined,'en')
  analytics.setConsent('granted')
  analytics.trackNavigation('project_click','/en/projects/')
  browser.location=new URL('https://showmeskills.github.io/en/projects/?private=omitted')
  analytics.trackPageView()
  analytics.trackPageView()
  analytics.flushNavigation()
  assert.deepEqual(browser.dataLayer.filter(args=>args[0]==='event').map(args=>args[1]),[
    'page_view','page_view','project_click',
  ])
  assert.equal(browser.dataLayer.find(args=>args[2]?.page_title&&args[1]==='page_view')[2].page_location,
    'https://showmeskills.github.io/en/projects/')
})
