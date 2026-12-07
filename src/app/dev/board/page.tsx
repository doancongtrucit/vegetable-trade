import { notFound } from 'next/navigation'
import { DevBoardPreview } from './DevBoardPreview'
import { DevHostPreview } from './DevHostPreview'

/**
 * Dev-only preview of the board with fake data (no Supabase needed).
 * `?host=1` shows the host controls wired to an in-memory fake (PIN 1234).
 */
export default async function DevBoardPage({ searchParams }: PageProps<'/dev/board'>) {
  if (process.env.NODE_ENV === 'production') notFound()
  const { host } = await searchParams
  return host === '1' ? <DevHostPreview /> : <DevBoardPreview />
}
