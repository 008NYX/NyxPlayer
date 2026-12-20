"use client";
import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { LogIn, AlertCircle, Loader2 } from "lucide-react";

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const rawNext = params.get("next") || "/inicio";
  // Só aceita caminho do próprio site: bloqueia //outro-site.com e links externos.
  const next = rawNext.startsWith("/") && !rawNext.startsWith("//") ? rawNext : "/inicio";
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const json = await res.json();
      if (!json.ok) {
        setError(json.error || "Não foi possível entrar.");
        return;
      }
      // Escolher o perfil antes de entrar no site (estilo Netflix).
      const target = next === "/inicio" ? "/perfis" : `/perfis?next=${encodeURIComponent(next)}`;
      router.replace(target);
      router.refresh();
    } catch {
      setError("Falha de conexão. Tente de novo.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={submit} className="surface p-7 space-y-5">
      <div>
        <p className="eyebrow mb-2 text-brand-light">Acesso</p>
        <h1 className="font-display text-2xl font-extrabold tracking-[-0.03em] text-text">Entrar na sua conta</h1>
        <p className="mt-2 text-[13px] leading-relaxed text-text-muted">Use o usuário e a senha criados pelo administrador.</p>
      </div>

      <label className="block">
        <span className="text-xs font-medium text-text-muted">Usuário</span>
        <input
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          autoComplete="username"
          autoFocus
          required
          className="input mt-1.5 h-11"
        />
      </label>

      <label className="block">
        <span className="text-xs font-medium text-text-muted">Senha</span>
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="current-password"
          required
          className="input mt-1.5 h-11"
        />
      </label>

      {error && (
        <p className="flex items-start gap-2 text-sm text-rose-300 bg-rose-500/10 border border-rose-500/20 rounded-lg p-3">
          <AlertCircle size={16} className="mt-0.5 shrink-0" /> {error}
        </p>
      )}

      <button type="submit" disabled={loading} className="btn-primary h-11 w-full justify-center">
        {loading ? <Loader2 size={16} className="animate-spin" /> : <LogIn size={16} />}
        {loading ? "Entrando..." : "Entrar"}
      </button>

      <p className="text-xs text-text-dim text-center pt-1">Não tem conta? Peça ao administrador.</p>
    </form>
  );
}

export default function LoginPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-bg px-4 py-16">
      <div className="w-full max-w-sm">
        <div className="mb-7 flex items-center justify-center gap-2.5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/favicon.svg" alt="NyxPlayer" width={40} height={40} className="h-10 w-10 rounded-lg" />
          <span className="font-display text-2xl font-extrabold tracking-[-0.03em] text-text">Nyx<span className="text-brand-light">Player</span></span>
        </div>
        <Suspense fallback={<div className="surface p-6 text-sm text-text-muted">Carregando…</div>}>
          <LoginForm />
        </Suspense>
      </div>
    </div>
  );
}
