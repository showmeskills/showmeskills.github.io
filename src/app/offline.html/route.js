import {dictionary} from '@/i18n/dictionaries.mjs'
import {escapeMarkup} from '@/i18n/feed.mjs'
export const dynamic='force-static'
export function GET(){
  const en=dictionary('en').site,zh=dictionary('zh').site
  const e=escapeMarkup
  return new Response(`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${e(en.offlineTitle)} · ${e(en.name)}</title><style>html{background:#0b1216;color:#eef7f8;font:1rem/1.55 system-ui}main{max-width:36rem;margin:12vh auto;padding:0 24px}h1{font-size:2.5rem}button{padding:12px 18px;border:0;border-radius:7px;background:#00d9e5;color:#031c20;font:inherit;font-weight:750}</style><main><h1>${e(en.offlineTitle)}</h1><p>${e(en.offlineBody)}</p><p lang="zh-Hans">${e(zh.offlineTitle)}。 ${e(zh.offlineBody)}</p><button type="button" onclick="location.reload()">${e(en.retry)} · ${e(zh.retry)}</button></main></html>`,{headers:{'content-type':'text/html; charset=utf-8'}})
}
