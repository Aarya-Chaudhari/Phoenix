import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
export async function POST(request: Request) {
  try {
    const { mode, email, password } = await request.json();
    if (!email || typeof email !== "string" || typeof password !== "string" || password.length < 8) return NextResponse.json({ error: "Enter a valid email and a password of at least 8 characters." }, { status: 400 });
    const supabase = await createClient();
    const result = mode === "signup" ? await supabase.auth.signUp({ email, password }) : await supabase.auth.signInWithPassword({ email, password });
    if (result.error) return NextResponse.json({ error: result.error.message }, { status: 400 });
    return NextResponse.json({ confirmationRequired: mode === "signup" && !result.data.session });
  } catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : "Authentication service unavailable." }, { status: 503 }); }
}
export async function DELETE() { try { const supabase = await createClient(); await supabase.auth.signOut(); return NextResponse.json({ ok: true }); } catch { return NextResponse.json({ error: "Sign out failed." }, { status: 503 }); } }
