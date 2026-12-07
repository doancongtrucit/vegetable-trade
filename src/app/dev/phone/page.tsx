import { notFound } from 'next/navigation'
import { DevPhonePreview } from './DevPhonePreview'

/** Dev-only preview of the phone view with fake data (no Supabase needed). */
export default function DevPhonePage() {
  if (process.env.NODE_ENV === 'production') notFound()
  return <DevPhonePreview />
}
