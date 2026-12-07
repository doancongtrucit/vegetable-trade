import 'server-only'
import { createClient, type SupabaseClient } from '@supabase/supabase-js'

// Server-only: uses the service role key. Never import from client code.
let client: SupabaseClient | null = null

export function supabaseAdmin(): SupabaseClient {
  if (client) return client
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) throw new Error('Supabase env vars are not configured')
  client = createClient(url, key, { auth: { persistSession: false } })
  return client
}
