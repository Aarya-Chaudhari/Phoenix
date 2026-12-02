import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { decryptSecret } from "@/lib/crypto";
export async function GET(request: Request) {
  try {
    const supabase = await createClient();
    const configuredOrigin = process.env.NEXT_PUBLIC_SITE_URL;
    const requestUrl = new URL(request.url);
    const origin = configuredOrigin ? new URL(configuredOrigin).origin : ["localhost", "127.0.0.1"].includes(requestUrl.hostname) ? requestUrl.origin : null;
    if (!origin) throw new Error("Set NEXT_PUBLIC_SITE_URL before enabling GitHub OAuth in production.");
    const redirectTo = `${origin}/auth/callback`;
    const { data: { user } } = await supabase.auth.getUser();
    const result = user
      ? await supabase.auth.linkIdentity({ provider: "github", options: { redirectTo, scopes: "read:user repo" } })
      : await supabase.auth.signInWithOAuth({ provider: "github", options: { redirectTo, scopes: "read:user repo" } });
    if (result.error || !result.data.url) throw result.error ?? new Error("GitHub OAuth is not configured."); return NextResponse.redirect(result.data.url);
  }
  catch (error) { const url = new URL("/auth", request.url); url.searchParams.set("error", error instanceof Error ? error.message : "GitHub OAuth unavailable"); return NextResponse.redirect(url); }
}
export async function DELETE() {
  const supabase = await createClient(); const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  try {
    const admin = createAdminClient();
    const { data, error } = await admin.from("github_connections").select("encrypted_access_token").eq("user_id", user.id).maybeSingle();
    if (error) throw error;
    if (data) {
      const clientId = process.env.GITHUB_OAUTH_CLIENT_ID; const clientSecret = process.env.GITHUB_OAUTH_CLIENT_SECRET;
      if (!clientId || !clientSecret) return NextResponse.json({ error: "Set GitHub OAuth app credentials to revoke tokens." }, { status: 503 });
      const token = decryptSecret(data.encrypted_access_token);
      const revoke = await fetch(`https://api.github.com/applications/${clientId}/grant`, { method: "DELETE", headers: { Authorization: `Basic ${Buffer.from(`${clientId}:${clientSecret}`).toString("base64")}`, Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28", "Content-Type": "application/json" }, body: JSON.stringify({ access_token: token }) });
      if (!revoke.ok && revoke.status !== 404) throw new Error(`GitHub token revocation failed (${revoke.status}).`);
    }
    await admin.from("github_connections").delete().eq("user_id", user.id);
    return NextResponse.json({ ok: true });
  } catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : "Could not disconnect GitHub." }, { status: 503 }); }
}

