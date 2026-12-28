import { createBrowserClient } from "@supabase/ssr";
import { supabaseAnonKey, supabaseUrl } from "./config";

export function browserClient() {
  if (!supabaseUrl || !supabaseAnonKey) throw new Error("Konfigurasi Supabase belum diisi.");
  return createBrowserClient(supabaseUrl, supabaseAnonKey);
}
