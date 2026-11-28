import {LocalizedPage,localizedMetadata,staticPageParams} from '@/ui/LocalizedPage'
import {resolveRoute} from '@/i18n/dictionaries.mjs'

export const dynamicParams=false
export function generateStaticParams(){return staticPageParams()}
export async function generateMetadata({params}){
  return localizedMetadata(await resolveRoute(params))
}
export default async function Page({params}){
  return <LocalizedPage {...await resolveRoute(params)}/>
}
