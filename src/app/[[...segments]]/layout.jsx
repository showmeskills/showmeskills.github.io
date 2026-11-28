import SiteDocument from '@/ui/SiteDocument'
import {pagePath,resolveRoute} from '@/i18n/dictionaries.mjs'

export default async function Layout({children,params}){
  const {locale,segments}=await resolveRoute(params)
  return <SiteDocument locale={locale} page={pagePath(segments)}>{children}</SiteDocument>
}
