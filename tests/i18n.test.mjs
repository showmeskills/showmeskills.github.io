import {test} from 'node:test'
import assert from 'node:assert/strict'
import {dictionary,locales} from '../src/i18n/dictionaries.mjs'
import {rss} from '../src/i18n/feed.mjs'

function shape(value){
  if(Array.isArray(value))return value.map(shape)
  if(value&&typeof value==='object')return Object.fromEntries(Object.entries(value).map(([key,item])=>[key,shape(item)]))
  assert.equal(typeof value,'string')
  assert.ok(value.trim(),'Empty translation')
  return 'text'
}

test('all UI keys, article slugs and sections match the source locale',()=>{
  const expected=shape(dictionary('en'))
  for(const locale of Object.keys(locales))assert.deepEqual(shape(dictionary(locale)),expected,locale)
})

test('the Chinese feed uses translated titles and matching Chinese article routes',async()=>{
  const text=await rss('zh').text()
  for(const [slug,post] of Object.entries(dictionary('zh').articles)){
    assert.ok(text.includes(post.title),post.title)
    assert.ok(text.includes('/zh/writing/'+slug+'/'),slug)
  }
})

test('English uses /en across the site and old paths still resolve to English',async()=>{
  const {resolveRoute}=await import('../src/i18n/dictionaries.mjs')
  const {localized}=await import('../src/site.mjs')
  assert.equal(localized('/', 'en'),'/en/')
  assert.equal(localized('/projects/', 'en'),'/en/projects/')
  assert.equal(localized('/projects/', 'zh'),'/zh/projects/')
  assert.deepEqual(await resolveRoute({}),{locale:'en',segments:[]})
  assert.deepEqual(await resolveRoute({segments:['en']}),{locale:'en',segments:[]})
  assert.deepEqual(await resolveRoute({segments:['zh']}),{locale:'zh',segments:[]})
  assert.deepEqual(await resolveRoute({segments:['writing','nextjs-headless-cms-seo']}),{locale:'en',segments:['writing','nextjs-headless-cms-seo']})
  assert.deepEqual(await resolveRoute({segments:['en','writing','nextjs-headless-cms-seo']}),{locale:'en',segments:['writing','nextjs-headless-cms-seo']})
  assert.deepEqual(await resolveRoute({segments:['zh','writing','nextjs-headless-cms-seo']}),{locale:'zh',segments:['writing','nextjs-headless-cms-seo']})
})

test('homepage introduction focuses on capabilities and the banner covers real projects in both locales',async()=>{
  const {featuredProjects,projectCatalog}=await import('../src/content/projects.mjs')
  for(const locale of Object.keys(locales)){
    const {home,projects}=dictionary(locale)
    assert.doesNotMatch(home.byline,/terry yan|full[ -]stack|全栈/i)
    assert.deepEqual(Object.keys(projects).sort(),Object.keys(projectCatalog).sort())
    for(const [key,{icons,screens}] of Object.entries(featuredProjects)){
      const project=projects[key]
      if(screens){
        assert.deepEqual(Object.keys(project.showcase.screenLabels),screens.map(screen=>screen.id))
      }else{
        assert.equal(project.showcase.steps.length,icons.length,key)
      }
    }
    for(const key of ['frontend','talia']){
      assert.equal(projects[key].sections.length,3,key)
      assert.deepEqual(Object.keys(projects[key].links),Object.keys(projectCatalog[key].links))
    }
  }
})
