import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

export async function proxy(request: NextRequest) {
  if (request.nextUrl.pathname === "/") return NextResponse.next();
  if (request.nextUrl.pathname === "/api/repositories" && request.method === "POST") return NextResponse.next();
  if (request.nextUrl.pathname.startsWith("/api/repositories/jobs/")) return NextResponse.next();
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) {
    if (request.nextUrl.pathname.startsWith("/api/")) return NextResponse.json({ error: "Authentication is not configured." }, { status: 503 });
    return NextResponse.redirect(new URL("/auth?setup=required", request.url));
  }
  let response = NextResponse.next({ request });
  const supabase = createServerClient(url, key, { cookies: {
    getAll: () => request.cookies.getAll(),
    setAll: (values) => { values.forEach(({ name, value }) => request.cookies.set(name, value)); response = NextResponse.next({ request }); values.forEach(({ name, value, options }) => response.cookies.set(name, value, options)); },
  } });
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    if (request.nextUrl.pathname.startsWith("/api/")) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
    return NextResponse.redirect(new URL("/auth", request.url));
  }
  return response;
}

export const config = { matcher: ["/((?!auth(?:/|$)|api/auth(?:/|$)|api/github/connect(?:/|$)|_next/static|_next/image|favicon.ico).*)"] };
