'use client'

import { use } from 'react'
import { PhoneRoom } from '@/components/player/PhoneRoom'

function decodeCode(raw: string): string {
  try {
    return decodeURIComponent(raw).toUpperCase()
  } catch {
    return raw.toUpperCase() // malformed %-escape
  }
}

export default function PhonePage({ params }: { params: Promise<{ code: string }> }) {
  const code = decodeCode(use(params).code)
  return <PhoneRoom code={code} />
}
