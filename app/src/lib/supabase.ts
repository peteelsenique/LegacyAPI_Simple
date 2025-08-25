import { createClient } from '@supabase/supabase-js';
import type { Database } from '@/types/database';
import { supabaseConfig } from '@/lib/config/supabase-config';

// Client-side Supabase instance (singleton)
let clientInstance: ReturnType<typeof createClient<Database>> | null = null;

export const getSupabaseClient = () => {
  if (!clientInstance) {
    const config = supabaseConfig.getConfig();
    clientInstance = createClient<Database>(config.url, config.anonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
      },
    });
  }
  return clientInstance;
};

// Server-side Supabase instance (singleton) - uses service key if available
let serverInstance: ReturnType<typeof createClient<Database>> | null = null;

export const getSupabaseServer = () => {
  if (!serverInstance) {
    const config = supabaseConfig.getConfig();
    // Use service key if available, otherwise use anon key
    const key = config.serviceKey || config.anonKey;
    
    serverInstance = createClient<Database>(config.url, key, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });
  }
  return serverInstance;
};

// Export a default client for convenience
export const supabase = getSupabaseClient();