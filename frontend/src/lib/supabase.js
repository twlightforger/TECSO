// Optional browser-side Supabase client for explicitly public, anon-key-only use.
// The production TECSO app currently reads/writes through FastAPI; never put a
// service-role key or database password in VITE_* variables.
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase = supabaseUrl && supabaseAnonKey
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;
