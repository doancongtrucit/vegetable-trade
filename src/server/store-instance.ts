import 'server-only'
import { SupabaseStore } from './supabase-store'
import { supabaseAdmin } from './supabase-admin'

let store: SupabaseStore | null = null

/** Lazily created store; route handlers call this per request. */
export function getStore(): SupabaseStore {
  return (store ??= new SupabaseStore(supabaseAdmin()))
}
