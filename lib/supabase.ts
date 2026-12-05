import { createClient, SupabaseClient } from '@supabase/supabase-js';

// Client Supabase usato SOLO dal server (API routes).
// Usa la chiave segreta: non deve mai avere il prefisso NEXT_PUBLIC e non va mai nel codice.
let client: SupabaseClient | null = null;

export function supabaseAdmin(): SupabaseClient {
  if (client) return client;
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) throw new Error('SUPABASE_URL o SUPABASE_SECRET_KEY mancanti');
  client = createClient(url, key, { auth: { persistSession: false } });
  return client;
}

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
