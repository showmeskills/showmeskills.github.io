import {dictionary} from './dictionaries.mjs'
import {absolute,localized} from '../site.mjs'
export const escapeMarkup=text=>text.replace(/[<>&"]/g,char=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;'}[char]))
export function rss(locale){
  const {site,pages,articles}=dictionary(locale)
  const escape=escapeMarkup
  const url=path=>escape(absolute(localized(path,locale)))
  const items=Object.entries(articles).map(([slug,post])=>{
    const link=url('/writing/'+slug+'/')
    return `<item><title>${escape(post.title)}</title><link>${link}</link><guid>${link}</guid><description>${escape(post.intro)}</description></item>`
  }).join('')
  return new Response(`<?xml version="1.0" encoding="utf-8"?><rss version="2.0"><channel><title>${escape(site.rssTitle)}</title><link>${url('/writing/')}</link><description>${escape(pages.writing.description)}</description>${items}</channel></rss>`,{headers:{'content-type':'application/rss+xml; charset=utf-8'}})
}
