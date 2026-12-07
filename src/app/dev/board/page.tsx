import { notFound } from 'next/navigation'
import { DevBoardPreview } from './DevBoardPreview'

/** Dev-only preview of the board with fake data (no Supabase needed). */
export default function DevBoardPage() {
  if (process.env.NODE_ENV === 'production') notFound()
  return <DevBoardPreview />
}
