import {base,localized,metadataFor,seoName} from '@/site.mjs'
import {dictionary} from '@/i18n/dictionaries.mjs'
import SiteDocument from '@/ui/SiteDocument'

const {site}=dictionary('en')
export const metadata=metadataFor('/','en',site.notFound+' | '+seoName,site.description,true)
export default function GlobalNotFound(){
  return <SiteDocument locale="en"><section className="shell page">
    <h1>{site.notFound}</h1><a className="button" href={base+localized('/','en')}>{site.backHome}</a>
  </section></SiteDocument>
}
