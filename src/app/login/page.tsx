"use client";
import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { LogIn, AlertCircle, Loader2 } from "lucide-react";

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const next = params.get("next") || "/inicio";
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
      router.replace(next.startsWith("/") ? next : "/inicio");
      router.refresh();
    } catch {
      setError("Falha de conexão. Tente de novo.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={submit} className="surface p-6 space-y-4 animate-popIn">
      <div>
        <h1 className="text-lg font-bold text-white">Entrar na sua conta</h1>
        <p className="text-sm text-text-muted mt-1">Use o usuário e a senha criados pelo administrador.</p>
      </div>

      <label className="block">
        <span className="text-xs font-medium text-text-muted">Usuário</span>
        <input
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          autoComplete="username"
          autoFocus
          required
          className="mt-1 w-full h-10 px-3 rounded-lg bg-white/5 border border-line text-sm text-white outline-none focus:border-brand/60"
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
          className="mt-1 w-full h-10 px-3 rounded-lg bg-white/5 border border-line text-sm text-white outline-none focus:border-brand/60"
        />
      </label>

      {error && (
        <p className="flex items-start gap-2 text-sm text-rose-300 bg-rose-500/10 border border-rose-500/20 rounded-lg p-3">
          <AlertCircle size={16} className="mt-0.5 shrink-0" /> {error}
        </p>
      )}

      <button type="submit" disabled={loading} className="btn-primary w-full justify-center">
        {loading ? <Loader2 size={16} className="animate-spin" /> : <LogIn size={16} />}
        {loading ? "Entrando..." : "Entrar"}
      </button>

      <p className="text-xs text-text-dim text-center pt-1">Não tem conta? Peça ao administrador.</p>
    </form>
  );
}

export default function LoginPage() {
  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-16">
      <div className="w-full max-w-sm">
        <div className="flex items-center justify-center gap-2 mb-6 animate-fadeUp">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/favicon.svg" alt="NyxPlayer" width={36} height={36} className="w-9 h-9 rounded-xl shadow-glow" />
          <span className="text-xl font-bold text-white">Nyx<span className="text-brand-light">Player</span></span>
        </div>
        <Suspense fallback={<div className="surface p-6 text-sm text-text-muted">Carregando…</div>}>
          <LoginForm />
        </Suspense>
      </div>
    </div>
  );
}
