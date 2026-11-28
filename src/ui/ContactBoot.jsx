'use client'
import {useEffect} from 'react'
export default function ContactBoot() {
  useEffect(()=>{void import('../contact-client.ts')},[])
  return null
}
