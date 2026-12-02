import nextEnv from "@next/env";
import { createClient } from "@supabase/supabase-js";

nextEnv.loadEnvConfig(process.cwd());
if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
  console.log("supabase_env_missing");
  process.exit(2);
}
const client = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
const { error } = await client.from("ingestion_jobs").select("id").limit(1);
console.log(error ? `ingestion_schema_unavailable:${error.code ?? "unknown"}` : "ingestion_schema_available");
