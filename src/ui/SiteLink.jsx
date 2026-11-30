'use client'

import Link from 'next/link'
import {base} from '@/site.mjs'

export default function SiteLink({href,...props}) {
  return <Link href={base&&href.startsWith(base+'/')?href.slice(base.length):href} {...props} />
}
