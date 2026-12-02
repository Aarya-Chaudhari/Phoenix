import { createHash, randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { ingestRepository, parseGithubUrl, repositoryDedupeKey } from "@/lib/github";
import { decryptSecret } from "@/lib/crypto";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    if (typeof body.url !== "string") return NextResponse.json({ error: "Repository URL is required." }, { status: 400 });
    const { owner, repo } = parseGithubUrl(body.url);
    const supabase = await createClient(); const { data: { user } } = await supabase.auth.getUser();
    const admin = createAdminClient(); const accessToken = user ? null : randomBytes(32).toString("base64url");
    const values = { user_id: user?.id ?? null, submitted_url: `https://github.com/${owner}/${repo}`, owner, repo, dedupe_key: repositoryDedupeKey(owner, repo), access_token_hash: accessToken ? createHash("sha256").update(accessToken).digest("hex") : null };
    let deduplicated = false;
    let { data: job, error } = await admin.from("ingestion_jobs").insert(values).select("id,status,stage,progress,created_at").single();
    if (error?.code === "PGRST205") {
      let token: string | undefined;
      if (user) {
        const { data: connection } = await admin.from("github_connections").select("encrypted_access_token").eq("user_id", user.id).maybeSingle();
        if (connection) token = decryptSecret(connection.encrypted_access_token);
      }
      try {
        const data = await ingestRepository(owner, repo, token);
        return NextResponse.json({ prototypeMode: true, saved: false, data, warning: "Repository analysis completed in local prototype mode. Apply the ingestion jobs migration and run the worker for durable background jobs." });
      } catch (crawlError) {
        const message = crawlError instanceof Error ? crawlError.message : "GitHub could not read this repository.";
        const status = /rate limit/i.test(message) ? 429 : /valid GitHub|format:|Only https/.test(message) ? 400 : 422;
        return NextResponse.json({ error: message }, { status });
      }
    }
    if (error?.code === "23505") {
      deduplicated = true;
      const query = admin.from("ingestion_jobs").select("id,status,stage,progress,created_at").eq("dedupe_key", values.dedupe_key).in("status", ["pending", "processing"]).order("created_at", { ascending: false }).limit(1);
      const found = user ? await query.eq("user_id", user.id).maybeSingle() : await query.is("user_id", null).maybeSingle();
      job = found.data; error = found.error;
      if (!error && job && accessToken) await admin.from("ingestion_jobs").update({ access_token_hash: values.access_token_hash }).eq("id", job.id);
    }
    if (error || !job) throw error ?? new Error("Could not queue repository ingestion.");
    return NextResponse.json({ job, accessToken, deduplicated }, { status: 202 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not queue repository ingestion.";
    const status = /valid GitHub|format:|Only https/.test(message) ? 400 : /not configured/.test(message) ? 503 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}

export async function GET() {
  try {
    const supabase = await createClient(); const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Sign in to view saved repositories." }, { status: 401 });
    const admin = createAdminClient();
    const { data, error } = await admin.from("repositories").select("id,full_name,url,is_private,default_branch,metadata,created_at,repository_analyses(id,status,progress,error,created_at,completed_at)").eq("user_id", user.id).order("updated_at", { ascending: false }).range(0, 49);
    if (error) throw error;
    return NextResponse.json({ repositories: data });
  } catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : "Could not load repositories." }, { status: 503 }); }
}
