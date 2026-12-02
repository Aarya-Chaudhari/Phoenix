import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
export async function GET() {
  const supabase = await createClient(); const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ jobs: [] });
  const admin = createAdminClient();
  const { data, error } = await admin.from("ingestion_jobs").select("id,status,stage,progress,details,error,attempts,max_attempts,created_at,updated_at,completed_at").eq("user_id", user.id).in("status", ["pending", "processing", "failed"]).order("created_at", { ascending: false }).limit(20);
  if (error) return NextResponse.json({ error: "Could not load ingestion jobs." }, { status: 503 });
  return NextResponse.json({ jobs: data });
}
