import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { encryptSecret } from "@/lib/crypto";
export async function GET(request: Request) {
  const url = new URL(request.url);
  const origin = process.env.NEXT_PUBLIC_SITE_URL ? new URL(process.env.NEXT_PUBLIC_SITE_URL).origin : ["localhost", "127.0.0.1"].includes(url.hostname) ? url.origin : null;
  if (!origin) return new Response("OAuth callback origin is not configured.", { status: 503 });
  const code = url.searchParams.get("code");
  const oauthError = url.searchParams.get("error_description") ?? url.searchParams.get("error");
  if (oauthError) { const target = new URL("/auth", origin); target.searchParams.set("error", oauthError.slice(0, 180)); return NextResponse.redirect(target); }
  if (code) {
    const supabase = await createClient(); const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error && data.session) {
      if (data.session.provider_token && data.user) {
        const githubIdentity = data.user.identities?.find((identity) => identity.provider === "github");
        const githubId = Number(githubIdentity?.identity_data?.provider_id ?? githubIdentity?.identity_data?.sub);
        const githubLogin = String(githubIdentity?.identity_data?.user_name ?? githubIdentity?.identity_data?.preferred_username ?? "GitHub user");
        try {
          if (!Number.isSafeInteger(githubId) || githubId <= 0) throw new Error("GitHub identity is incomplete.");
          const admin = createAdminClient();
          const { error: persistError } = await admin.from("github_connections").upsert({ user_id: data.user.id, github_user_id: githubId, github_login: githubLogin, encrypted_access_token: encryptSecret(data.session.provider_token), permissions: { scope: "read:user repo" }, status: "connected" }, { onConflict: "user_id" });
          if (persistError) throw persistError;
          // Supabase includes provider credentials in the OAuth session response. Persist the GitHub token above,
          // then write a clean Phoenix session so provider tokens never remain in browser cookies.
          const { error: cleanSessionError } = await supabase.auth.setSession({ access_token: data.session.access_token, refresh_token: data.session.refresh_token });
          if (cleanSessionError) throw cleanSessionError;
        } catch {
          await supabase.auth.signOut({ scope: "local" });
          return NextResponse.redirect(new URL("/auth?error=github_connection", origin));
        }
      }
      return NextResponse.redirect(new URL("/dashboard", origin));
    }
  }
  return NextResponse.redirect(new URL("/auth?error=oauth", origin));
}
