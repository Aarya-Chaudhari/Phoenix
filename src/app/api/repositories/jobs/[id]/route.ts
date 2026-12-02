import { createHash, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
type Context = { params: Promise<{ id: string }> };
async function authorized(id: string, request: Request) {
  const supabase = await createClient(); const { data: { user } } = await supabase.auth.getUser();
  const admin = createAdminClient();
  const { data: job } = await admin.from("ingestion_jobs").select("id,user_id,access_token_hash,status,attempts,max_attempts").eq("id", id).maybeSingle();
  if (!job) return { job: null, admin };
  if (user && job.user_id === user.id) return { job, admin };
  const provided = request.headers.get("x-ingestion-token") ?? "";
  const hash = createHash("sha256").update(provided).digest();
  const expected = job.access_token_hash ? Buffer.from(job.access_token_hash, "hex") : Buffer.alloc(0);
  const matches = hash.length === expected.length && expected.length > 0 && timingSafeEqual(hash, expected);
  return { job: matches && !job.user_id ? job : null, admin };
}
export async function GET(request: Request, context: Context) {
  try {
    const { id } = await context.params; const { job, admin } = await authorized(id, request);
    if (!job) return NextResponse.json({ error: "Job not found." }, { status: 404 });
    const { data, error } = await admin.from("ingestion_jobs").select("id,status,stage,progress,details,error,attempts,max_attempts,created_at,updated_at,completed_at,repositories(full_name,is_private)").eq("id", id).single();
    if (error) throw error;
    return NextResponse.json({ job: data });
  } catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : "Could not read job status." }, { status: 503 }); }
}
export async function POST(request: Request, context: Context) {
  try {
    const { id } = await context.params; const { job, admin } = await authorized(id, request);
    if (!job) return NextResponse.json({ error: "Job not found." }, { status: 404 });
    if (job.status !== "failed") return NextResponse.json({ error: "Only failed jobs can be retried." }, { status: 409 });
    const { data, error } = await admin.from("ingestion_jobs").update({ status: "pending", stage: "pending", progress: 0, details: {}, error: null, attempts: 0, run_after: new Date().toISOString(), worker_id: null, claimed_at: null, heartbeat_at: null, completed_at: null, updated_at: new Date().toISOString() }).eq("id", id).eq("status", "failed").select("id,status,stage,progress").maybeSingle();
    if (error) throw error;
    if (!data) return NextResponse.json({ error: "Job changed before retry could be scheduled." }, { status: 409 });
    return NextResponse.json({ job: data }, { status: 202 });
  } catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : "Could not retry job." }, { status: 503 }); }
}
