import {readFile} from 'node:fs/promises'
import {runInNewContext} from 'node:vm'
import assert from 'node:assert/strict'
import {test} from 'node:test'

test('scoped PWA caches public documents and keeps contact and API data out', async () => {
  const scope='https://showmeskills.github.io/terry-blog/'
  const stored=new Map()
  const events=new Map()
  let offline=false
  const requests=[]
  const cache={
    async add(url){stored.set(url,new Response('Offline fallback'))},
    async put(request,response){stored.set(request.url,response)},
    async match(request){return stored.get(request.url??request)?.clone()},
    async keys(){return [...stored.keys()].map(url=>({url}))},
    async delete(request){stored.delete(request.url)},
  }
  const source=await readFile(new URL('../public/sw.js',import.meta.url),'utf8')
  runInNewContext(source,{
    URL,Response,
    caches:{open:async()=>cache,keys:async()=>[]},
    self:{registration:{scope},addEventListener:(name,callback)=>events.set(name,callback)},
    fetch:async request=>{
      requests.push(request.url)
      if(offline)throw new Error('offline')
      return new Response('Public HTML',{headers:{'Content-Type':'text/html'}})
    },
  })
  let install
  events.get('install')({waitUntil:value=>{install=value}})
  await install
  async function fetchPage(path,mode='navigate',method='GET'){
    let pending
    const writes=[]
    events.get('fetch')({
      request:{url:new URL(path,scope).href,method,mode},
      respondWith:value=>{pending=value},
      waitUntil:value=>writes.push(value),
    })
    const response=await pending
    await Promise.all(writes)
    return response?.text()
  }
  assert.equal(await fetchPage('zh/writing/react-angular-micro-frontends/'),'Public HTML')
  assert.equal(await fetchPage('en/'),'Public HTML')
  assert.equal(await fetchPage('en/writing/react-angular-micro-frontends/'),'Public HTML')
  assert.equal(await fetchPage('en/contact/'),'Public HTML')
  assert.equal(await fetchPage('zh/contact/'),'Public HTML')
  assert.equal(await fetchPage('api/chat','cors','POST'),undefined)
  assert.equal(await fetchPage('https://api.example.org/verify','cors'),undefined)
  assert.ok(!stored.has(scope+'zh/contact/'))
  assert.ok(!stored.has(scope+'en/contact/'))
  assert.equal(await fetchPage('admin'),undefined)
  assert.equal(await fetchPage('admin/'),undefined)
  assert.equal(await fetchPage('admin/app.js','cors'),undefined)
  offline=true
  assert.equal(await fetchPage('admin/'),undefined)
  assert.equal(await fetchPage('en/'),'Public HTML')
  assert.equal(await fetchPage('zh/writing/react-angular-micro-frontends/'),'Public HTML')
  assert.equal(await fetchPage('zh/contact/'),'Offline fallback')
  assert.equal(await fetchPage('en/writing/react-angular-micro-frontends/'),'Public HTML')
  assert.equal(await fetchPage('writing/unvisited/'),'Offline fallback')
  assert.ok(requests.every(url=>url.startsWith(scope)))
})
