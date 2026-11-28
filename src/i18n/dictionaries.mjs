import en from './en.json' with {type:'json'}
import zh from './zh.json' with {type:'json'}

export const locales = {
  en: {tag:'en',short:'EN',label:'English',dictionary:en},
  zh: {tag:'zh-Hans',short:'简中',label:'简体中文',dictionary:zh},
}

export function dictionary(locale) {
  return locales[locale].dictionary
}

export const pagePath=segments=>segments.length?'/'+segments.join('/')+'/':'/'

export async function resolveRoute(params){
  const {segments=[]}=await params
  const prefix=segments[0]
  if(prefix==='zh'||(prefix==='en'&&segments.length===1))return {locale:prefix,segments:segments.slice(1)}
  return {locale:'en',segments}
}
