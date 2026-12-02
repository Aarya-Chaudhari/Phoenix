"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function AuthPage() {
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState(""); const [password, setPassword] = useState("");
  const [error, setError] = useState(""); const [busy, setBusy] = useState(false);
  const router = useRouter();
  async function submit(event: React.FormEvent) {
    event.preventDefault(); setError(""); setBusy(true);
    const result = await fetch("/api/auth", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ mode, email, password }) });
    const body = await result.json(); setBusy(false);
    if (!result.ok) return setError(body.error ?? "Authentication failed.");
    if (mode === "signup" && body.confirmationRequired) return setError("Check your email to confirm your account, then sign in.");
    router.replace("/dashboard");
  }
  return <main style={{ minHeight: "100vh", display: "grid", placeItems: "center", background: "#100d14", color: "#f8f5fa", fontFamily: "system-ui" }}><section style={{ width: "min(420px,90vw)", padding: 32, border: "1px solid #342a3d", borderRadius: 18, background: "#18141d" }}><Link href="/" style={{ color: "#e879f9", textDecoration: "none" }}>← Phoenix</Link><h1>{mode === "login" ? "Welcome back" : "Create your Phoenix account"}</h1><form onSubmit={submit} style={{ display: "grid", gap: 14 }}><label>Email<input required type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} style={inputStyle} /></label><label>Password<input required minLength={8} type="password" autoComplete={mode === "login" ? "current-password" : "new-password"} value={password} onChange={(e) => setPassword(e.target.value)} style={inputStyle} /></label><button disabled={busy} style={buttonStyle}>{busy ? "Please wait…" : mode === "login" ? "Sign in" : "Create account"}</button></form>{error && <p role="alert">{error}</p>}<p><button onClick={() => setMode(mode === "login" ? "signup" : "login")} style={{ ...buttonStyle, background: "transparent" }}>{mode === "login" ? "Create an account" : "I already have an account"}</button></p><a href="/api/github/connect" style={{ color: "#d8b4fe" }}>Connect GitHub</a></section></main>;
}
const inputStyle = { display: "block", width: "100%", padding: 12, marginTop: 6, color: "#fff", background: "#100d14", border: "1px solid #51465b", borderRadius: 8 };
const buttonStyle = { width: "100%", padding: 12, color: "white", background: "#7e22ce", border: 0, borderRadius: 8, cursor: "pointer" };
