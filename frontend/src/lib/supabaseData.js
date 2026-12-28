// Optional direct reads for future public-only integrations. These helpers are
// deliberately not called at module import time; the main application uses the
// authenticated FastAPI API as its single source of truth.
import { supabase } from './supabase.js';

function client() {
  if (!supabase) {
    throw new Error('Supabase browser access is not configured. Use the TECSO API or set public VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY values.');
  }
  return supabase;
}

export async function getProducts() {
  const { data, error } = await client().from('products').select('*');
  if (error) throw error;
  return data;
}

export async function getShops() {
  const { data, error } = await client().from('shops').select('*');
  if (error) throw error;
  return data;
}
