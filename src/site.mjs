export const seoName = 'Terry Yan'
export const base = process.env.SITE_BASE || ''
export const origin = process.env.SITE_URL || 'https://showmeskills.github.io'
export const localized = (path, locale) => '/'+locale+path
export const absolute = path => new URL(base + path, origin).href
export function metadataFor(route,locale,title,description,noindex=false) {
  const url=absolute(localized(route,locale))
  const en=absolute(localized(route,'en'))
  const zh=absolute(localized(route,'zh'))
  return {title, description, keywords:['AI Developer','iGaming Developer','MimiGame Supporter'], manifest:base+'/site.webmanifest',
    icons:{
      icon:[{url:base+'/icons/ty-favicon.png',sizes:'32x32',type:'image/png'}],
      apple:[{url:base+'/icons/ty-apple.png',sizes:'180x180',type:'image/png'}],
    },
    appleWebApp:{capable:true,title:'Terry'},
    alternates:{canonical:url,languages:{en,'zh-Hans':zh,'x-default':en},types:{'application/rss+xml':absolute(localized('/rss.xml',locale))}},
    openGraph:{title,description,url,images:[absolute('/architecture.webp')]}, ...(noindex?{robots:{index:false}}:{})}
}
