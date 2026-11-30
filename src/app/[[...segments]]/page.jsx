import {LocalizedPage,localizedMetadata,staticPageParams} from '@/ui/LocalizedPage'
import {dictionary,locales,pagePath,resolveRoute} from '@/i18n/dictionaries.mjs'
import {base,localized,seoName} from '@/site.mjs'

export const dynamicParams=false
export function generateStaticParams(){return staticPageParams()}
export async function generateMetadata({params}){
  const route=await resolveRoute(params)
  const metadata=localizedMetadata(route)
  const [page,slug]=route.segments
  const article=page==='writing'&&slug?dictionary(route.locale).articles[slug]:null
  if(!article?.seoTitle&&!article?.seoDescription)return metadata
  const title=article.seoTitle?article.seoTitle+' | '+seoName:metadata.title
  const description=article.seoDescription||metadata.description
  return {...metadata,title,description,openGraph:{...metadata.openGraph,title,description}}
}

export default async function Page({params}){
  const route=await params
  const resolved=await resolveRoute(route)
  if(Object.hasOwn(locales,route.segments?.[0]))return <LocalizedPage {...resolved}/>

  const href=base+localized(pagePath(resolved.segments),'en')
  const destination=JSON.stringify(href).replace(/</g,'\\u003c')
  return <>
    <script dangerouslySetInnerHTML={{__html:'location.replace('+destination+'+location.search+location.hash)'}} />
    <noscript><meta httpEquiv="refresh" content={'0;url='+href}/></noscript>
    <p className="shell page"><a className="text-link" href={href}>{dictionary('en').site.continueEnglish}</a></p>
  </>
}
