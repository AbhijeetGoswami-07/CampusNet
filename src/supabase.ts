/**
 * @file Supabase client singleton.
 * Initializes the Supabase client when VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY
 * are provided, or falls back to null so local offline/demo flows continue working.
 */
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

export const supabase = supabaseUrl && supabaseAnonKey
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null
