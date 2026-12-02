import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { decryptSecret } from "@/lib/crypto";
import { githubRequestAll } from "@/lib/github";
export async function GET() {
  const supabase = await createClient(); const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  try {
    const admin = createAdminClient(); const { data, error } = await admin.from("github_connections").select("github_login,encrypted_access_token").eq("user_id", user.id).single();
    if (error || !data) return NextResponse.json({ connected: false, repositories: [] });
    const page = await githubRequestAll<{ id:number; full_name:string; html_url:string; private:boolean; description:string|null; default_branch:string; stargazers_count:number; language:string|null }>("/user/repos?per_page=100&sort=updated", decryptSecret(data.encrypted_access_token), Number(process.env.PHOENIX_MAX_API_PAGES ?? 10));
    return NextResponse.json({ connected: true, login: data.github_login, repositories: page.items, partial: page.partial, pages: page.pages });
  } catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : "Could not list GitHub repositories." }, { status: 502 }); }
}
