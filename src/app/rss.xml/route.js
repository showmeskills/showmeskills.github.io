import {rss} from '@/i18n/feed.mjs'
export const dynamic='force-static'
export function GET(){return rss('en')}
