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

test('English is the default homepage and existing article paths retain their languages',async()=>{
  const {resolveRoute}=await import('../src/i18n/dictionaries.mjs')
  assert.deepEqual(await resolveRoute({}),{locale:'en',segments:[]})
  assert.deepEqual(await resolveRoute({segments:['en']}),{locale:'en',segments:[]})
  assert.deepEqual(await resolveRoute({segments:['zh']}),{locale:'zh',segments:[]})
  assert.deepEqual(await resolveRoute({segments:['writing','nextjs-headless-cms-seo']}),{locale:'en',segments:['writing','nextjs-headless-cms-seo']})
  assert.deepEqual(await resolveRoute({segments:['zh','writing','nextjs-headless-cms-seo']}),{locale:'zh',segments:['writing','nextjs-headless-cms-seo']})
})
