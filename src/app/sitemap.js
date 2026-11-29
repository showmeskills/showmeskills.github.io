import {absolute,localized} from '@/site.mjs'
import {dictionary,locales} from '@/i18n/dictionaries.mjs'
export const dynamic='force-static'
export default function sitemap(){
  const {pages,articles}=dictionary('en')
  const paths=['/',...Object.keys(pages).filter(page=>!['privacy','contact'].includes(page)).map(page=>'/'+page+'/'),
    ...Object.keys(articles).map(slug=>'/writing/'+slug+'/')]
  return paths.flatMap(path=>{
    const versions=Object.entries(locales).map(([locale,{tag}])=>[tag,absolute(localized(path,locale))])
    const languages={...Object.fromEntries(versions),'x-default':absolute(localized(path,'en'))}
    return versions.map(([,url])=>({url,alternates:{languages}}))
  })
}
