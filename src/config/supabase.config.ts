import "dotenv/config";

import "dotenv/config";

import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

console.log("TESTE_RAILWAY:", process.env.TESTE_RAILWAY);
console.log("SUPABASE_URL existe?", Boolean(process.env.SUPABASE_URL));
console.log("SERVICE_ROLE existe?", Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY));

if (!supabaseUrl) {
  throw new Error("SUPABASE_URL não encontrada no .env");
}

if (!supabaseServiceRoleKey) {
  throw new Error("SUPABASE_SERVICE_ROLE_KEY não encontrada no .env");
}

export const supabaseAdmin = createClient(
  supabaseUrl,
  supabaseServiceRoleKey,
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  },
);