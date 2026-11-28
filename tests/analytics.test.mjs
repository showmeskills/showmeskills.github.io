import assert from 'node:assert/strict'
import {test} from 'node:test'
import {createAnalytics} from '../src/analytics.mjs'

function setup(host = 'showmeskills.github.io') {
  const scripts = []
  const browser = {location: new URL('https://'+host+'/zh/contact/?email=secret#token')}
  const document = {
    documentElement: {lang: 'zh-Hans'},
    querySelector: () => ({href: 'https://showmeskills.github.io/zh/contact/'}),
    createElement: () => ({}),
    head: {append: script => scripts.push(script)},
  }
  return {analytics: createAnalytics(browser, document), browser, scripts}
}

test('analytics starts automatically with regional storage defaults', () => {
  const {analytics, browser, scripts} = setup()
  analytics.setConsent('default')
  analytics.setConsent('default')
  assert.equal(scripts.length, 1)
  const defaults = browser.dataLayer.filter(args => args[0]==='consent' && args[1]==='default')
  assert.deepEqual(defaults.map(args => [args[2].analytics_storage, args[2].region]), [
    ['denied', undefined], ['granted', ['AU']],
  ])
  assert.ok(defaults.every(args => args[2].ad_storage==='denied' &&
    args[2].ad_user_data==='denied' && args[2].ad_personalization==='denied'))
  assert.equal(browser.dataLayer.filter(args => args[1]==='page_view').length, 1)
  assert.ok(!browser.dataLayer.some(args => args[1]==='update'))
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
  analytics.setConsent('default')
  assert.equal(scripts.length, 0)
  const live = setup()
  live.analytics.setConsent('granted')
  live.analytics.track('arbitrary_payload')
  live.analytics.track('language_switch', 'en')
  const events = live.browser.dataLayer.filter(args => args[0]==='event')
  assert.deepEqual(events.map(args => args[1]), ['page_view', 'language_switch'])
  assert.deepEqual(events[1][2], {site_language: 'zh-Hans', to_language: 'en'})
})
