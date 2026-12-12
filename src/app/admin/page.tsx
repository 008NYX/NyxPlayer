"use client";
import { useCallback, useEffect, useState } from "react";
import { ShieldCheck, Loader2, AlertCircle, Trash2, UserPlus, KeyRound, CalendarClock, LogOut, Ban, CheckCircle2, Clock, Copy, Gift } from "lucide-react";

interface Account {
  id: string;
  username: string;
  expiresAt: string;
  createdAt: string;
  disabled: boolean;
  expired: boolean;
  screens: number;
  onlineScreens: number;
  trial: boolean;
  trialEndsAt: string | null;
  trialExpired: boolean;
  endsAt: string | null;
}

const DURATIONS = [
  { label: "1 mês", months: 1 },
  { label: "2 meses", months: 2 },
  { label: "6 meses", months: 6 },
  { label: "12 meses", months: 12 },
];

const SCREEN_OPTIONS = [1, 2, 3, 4, 5];

function inMonths(months: number) {
  const d = new Date();
  d.setMonth(d.getMonth() + months);
  return d.toISOString().slice(0, 10);
}

function formatDate(iso: string) {
  const [y, m, d] = iso.split("-");
  return y && m && d ? `${d}/${m}/${y}` : iso;
}

function formatDateTime(iso?: string | null) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
}

const TRIAL_HOURS = [1, 3, 6, 12, 24, 48];

export default function AdminPage() {
  const [checking, setChecking] = useState(true);
  const [authed, setAuthed] = useState(false);
  const [adminPassword, setAdminPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [accounts, setAccounts] = useState<Account[]>([]);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [expiresAt, setExpiresAt] = useState(inMonths(1));
  const [screens, setScreens] = useState(1);
  const [rowDate, setRowDate] = useState<Record<string, string>>({});
  const [rowPass, setRowPass] = useState<Record<string, string>>({});
  const [trialUser, setTrialUser] = useState("");
  const [trialHours, setTrialHours] = useState("3");
  const [trialResult, setTrialResult] = useState<{ username: string; password: string } | null>(null);

  const load = useCallback(async () => {
    const res = await fetch("/api/admin/accounts", { cache: "no-store" });
    if (res.status === 401) {
      setAuthed(false);
      setAccounts([]);
      return false;
    }
    const json = await res.json();
    if (!json.ok) {
      setError(json.error || "Falha ao carregar as contas.");
      return false;
    }
    setAccounts(json.data as Account[]);
    setAuthed(true);
    return true;
  }, []);

  useEffect(() => {
    load().finally(() => setChecking(false));
  }, [load]);

  async function adminLogin(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: adminPassword }),
      });
      const json = await res.json();
      if (!json.ok) {
        setError(json.error || "Senha incorreta.");
        return;
      }
      setAdminPassword("");
      await load();
    } catch {
      setError("Falha de conexão.");
    } finally {
      setBusy(false);
    }
  }

  async function createAccount(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch("/api/admin/accounts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password, expiresAt, screens }),
      });
      const json = await res.json();
      if (!json.ok) {
        setError(json.error || "Não foi possível criar a conta.");
        return;
      }
      setNotice(`Conta "${json.data.username}" criada.`);
      setUsername("");
      setPassword("");
      setExpiresAt(inMonths(1));
      setScreens(1);
      await load();
    } catch {
      setError("Falha de conexão.");
    } finally {
      setBusy(false);
    }
  }

  async function createTrial(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setNotice(null);
    setTrialResult(null);
    try {
      const res = await fetch("/api/admin/accounts/trial", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: trialUser, hours: Number(trialHours) }),
      });
      const json = await res.json();
      if (!json.ok) {
        setError(json.error || "Não foi possível criar o teste.");
        return;
      }
      setTrialResult({ username: json.data.account.username, password: json.data.password });
      setTrialUser("");
      setTrialHours("3");
      await load();
    } catch {
      setError("Falha de conexão.");
    } finally {
      setBusy(false);
    }
  }

  async function copyTrial() {
    if (!trialResult) return;
    try {
      await navigator.clipboard.writeText(`Usuário: ${trialResult.username}\nSenha: ${trialResult.password}`);
      setNotice("Dados do teste copiados.");
    } catch {
      setError("Não foi possível copiar. Selecione o texto manualmente.");
    }
  }

  async function patchAccount(id: string, patch: { expiresAt?: string; password?: string; disabled?: boolean; screens?: number; clearDevices?: boolean }) {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch(`/api/admin/accounts/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      const json = await res.json();
      if (!json.ok) {
        setError(json.error || "Não foi possível salvar.");
        return;
      }
      setNotice(`Conta "${json.data.username}" atualizada.`);
      if (patch.password) setRowPass((p) => ({ ...p, [id]: "" }));
      await load();
    } catch {
      setError("Falha de conexão.");
    } finally {
      setBusy(false);
    }
  }

  async function removeAccount(account: Account) {
    if (!confirm(`Excluir a conta "${account.username}"? Isso não pode ser desfeito.`)) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch(`/api/admin/accounts/${account.id}`, { method: "DELETE" });
      const json = await res.json();
      if (!json.ok) {
        setError(json.error || "Não foi possível excluir.");
        return;
      }
      setNotice(`Conta "${account.username}" excluída.`);
      await load();
    } catch {
      setError("Falha de conexão.");
    } finally {
      setBusy(false);
    }
  }

  async function adminLogout() {
    await fetch("/api/admin/logout", { method: "POST" });
    setAuthed(false);
    setAccounts([]);
  }

  if (checking) {
    return (
      <div className="min-h-[60vh] grid place-items-center text-text-muted">
        <Loader2 size={22} className="animate-spin" />
      </div>
    );
  }

  if (!authed) {
    return (
      <div className="min-h-[80vh] flex items-center justify-center px-4 pt-24 pb-16">
        <form onSubmit={adminLogin} className="surface p-6 w-full max-w-sm space-y-4">
          <div className="flex items-center gap-2 text-brand-light"><ShieldCheck size={20} /><h1 className="text-lg font-bold text-white">Painel do administrador</h1></div>
          <p className="text-sm text-text-muted">Digite a senha definida em <code className="text-text">ADMIN_PASSWORD</code> no arquivo <code className="text-text">.env.local</code>.</p>
          <input
            type="password"
            value={adminPassword}
            onChange={(e) => setAdminPassword(e.target.value)}
            placeholder="Senha do administrador"
            autoFocus
            required
            className="w-full h-10 px-3 rounded-lg bg-white/5 border border-line text-sm text-white outline-none focus:border-brand/60"
          />
          {error && <p className="flex items-start gap-2 text-sm text-rose-300 bg-rose-500/10 border border-rose-500/20 rounded-lg p-3"><AlertCircle size={16} className="mt-0.5 shrink-0" />{error}</p>}
          <button type="submit" disabled={busy} className="btn-primary w-full justify-center">
            {busy ? <Loader2 size={16} className="animate-spin" /> : <KeyRound size={16} />} Entrar
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="pt-24 pb-16 container-app max-w-5xl">
      <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
        <div>
          <p className="text-brand-light text-xs font-semibold uppercase tracking-[0.2em] mb-2 flex items-center gap-2"><ShieldCheck size={14} /> Administração</p>
          <h1 className="text-3xl font-extrabold tracking-tight">Contas de acesso</h1>
          <p className="text-text-muted mt-2 text-sm">Crie logins, defina a data de expiração e desative contas.</p>
        </div>
        <button onClick={adminLogout} className="btn-ghost"><LogOut size={15} /> Sair do painel</button>
      </div>

      {error && <p className="mb-4 flex items-start gap-2 text-sm text-rose-300 bg-rose-500/10 border border-rose-500/20 rounded-lg p-3"><AlertCircle size={16} className="mt-0.5 shrink-0" />{error}</p>}
      {notice && <p className="mb-4 flex items-start gap-2 text-sm text-emerald-300 bg-emerald-500/10 border border-emerald-500/20 rounded-lg p-3"><CheckCircle2 size={16} className="mt-0.5 shrink-0" />{notice}</p>}

      <form onSubmit={createAccount} className="surface p-5 mb-8">
        <h2 className="font-semibold flex items-center gap-2 mb-4"><UserPlus size={17} className="text-brand-light" /> Nova conta</h2>
        <div className="grid gap-4 sm:grid-cols-4">
          <label className="block">
            <span className="text-xs font-medium text-text-muted">Usuário</span>
            <input value={username} onChange={(e) => setUsername(e.target.value)} required placeholder="ex: joao.silva"
              className="mt-1 w-full h-10 px-3 rounded-lg bg-white/5 border border-line text-sm text-white outline-none focus:border-brand/60" />
          </label>
          <label className="block">
            <span className="text-xs font-medium text-text-muted">Senha</span>
            <input value={password} onChange={(e) => setPassword(e.target.value)} required minLength={6} placeholder="mínimo 6 caracteres"
              className="mt-1 w-full h-10 px-3 rounded-lg bg-white/5 border border-line text-sm text-white outline-none focus:border-brand/60" />
          </label>
          <label className="block">
            <span className="text-xs font-medium text-text-muted">Expira em</span>
            <input type="date" value={expiresAt} onChange={(e) => setExpiresAt(e.target.value)} required
              className="mt-1 w-full h-10 px-3 rounded-lg bg-white/5 border border-line text-sm text-white outline-none focus:border-brand/60 [color-scheme:dark]" />
          </label>
          <label className="block">
            <span className="text-xs font-medium text-text-muted">Telas ao mesmo tempo</span>
            <select value={screens} onChange={(e) => setScreens(Number(e.target.value))}
              className="mt-1 w-full h-10 px-3 rounded-lg bg-white/5 border border-line text-sm text-white outline-none focus:border-brand/60">
              {SCREEN_OPTIONS.map((n) => <option key={n} value={n} className="bg-bg-card">{n} tela{n > 1 ? "s" : ""}</option>)}
            </select>
          </label>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="text-xs text-text-muted">Duração:</span>
          {DURATIONS.map((d) => (
            <button key={d.months} type="button" onClick={() => setExpiresAt(inMonths(d.months))}
              className={`chip ${expiresAt === inMonths(d.months) ? "chip-active" : ""}`}>
              {d.label}
            </button>
          ))}
        </div>

        <div className="mt-4 flex items-center justify-between gap-3">
          <p className="text-xs text-text-dim">A conta funciona até o fim do dia escolhido. Acima do limite de telas, a mais antiga é desconectada.</p>
          <button type="submit" disabled={busy} className="btn-primary">
            {busy ? <Loader2 size={15} className="animate-spin" /> : <UserPlus size={15} />} Criar conta
          </button>
        </div>
      </form>

      <form onSubmit={createTrial} className="surface p-5 mb-8 border-amber-300/20">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-semibold flex items-center gap-2"><Gift size={17} className="text-amber-300" /> Conta de teste grátis</h2>
            <p className="text-xs text-text-muted mt-1 max-w-xl">
              Escolha o nome e a duração em horas. A senha é gerada aqui. Quando o tempo acaba, o player para,
              mas o cliente continua entrando no site para ver o catálogo.
            </p>
          </div>
          <span className="text-[11px] px-2 py-1 rounded-full bg-amber-400/10 text-amber-300 border border-amber-300/25">Teste</span>
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <label className="block">
            <span className="text-xs font-medium text-text-muted">Usuário</span>
            <input value={trialUser} onChange={(e) => setTrialUser(e.target.value)} required placeholder="ex: teste.joao"
              className="mt-1 w-full h-10 px-3 rounded-lg bg-white/5 border border-line text-sm text-white outline-none focus:border-brand/60" />
          </label>
          <label className="block">
            <span className="text-xs font-medium text-text-muted">Duração (horas)</span>
            <input type="number" min={1} max={720} value={trialHours} onChange={(e) => setTrialHours(e.target.value)} required
              className="mt-1 w-full h-10 px-3 rounded-lg bg-white/5 border border-line text-sm text-white outline-none focus:border-brand/60" />
          </label>
          <div className="flex items-end">
            <button type="submit" disabled={busy} className="btn-primary w-full justify-center h-10">
              {busy ? <Loader2 size={15} className="animate-spin" /> : <Gift size={15} />} Criar teste grátis
            </button>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Clock size={13} className="text-text-muted" />
          {TRIAL_HOURS.map((h) => (
            <button key={h} type="button" onClick={() => setTrialHours(String(h))}
              className={`chip ${Number(trialHours) === h ? "chip-active" : ""}`}>
              {h}h
            </button>
          ))}
        </div>

        {trialResult && (
          <div className="mt-4 rounded-xl border border-emerald-500/25 bg-emerald-500/5 p-4">
            <p className="text-sm font-semibold text-emerald-300">Teste criado. Envie estes dados para o cliente:</p>
            <div className="mt-2 flex flex-wrap items-center gap-2 text-sm font-mono">
              <span className="px-2 py-1 rounded bg-black/40 border border-white/10">usuário: {trialResult.username}</span>
              <span className="px-2 py-1 rounded bg-black/40 border border-white/10">senha: {trialResult.password}</span>
              <button type="button" onClick={copyTrial} className="btn-ghost text-xs py-1.5 px-3">
                <Copy size={13} /> Copiar
              </button>
            </div>
            <p className="text-xs text-text-muted mt-2">A senha aparece só agora. Anote ou mande para o cliente.</p>
          </div>
        )}
      </form>

      <h2 className="font-semibold mb-3">Contas ({accounts.length})</h2>

      {accounts.length === 0 ? (
        <p className="surface p-8 text-center text-sm text-text-muted">Nenhuma conta ainda. Crie a primeira acima.</p>
      ) : (
        <div className="space-y-3">
          {accounts.map((account) => {
            const status = account.disabled
              ? "Desativada"
              : account.trial
                ? account.expired
                  ? "Teste vencido"
                  : "Teste ativo"
                : account.expired
                  ? "Expirada"
                  : "Ativa";
            const statusColor = account.disabled || account.expired ? "text-rose-300 bg-rose-500/10 border-rose-500/20" : "text-emerald-300 bg-emerald-500/10 border-emerald-500/20";
            return (
              <div key={account.id} className="surface p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-semibold truncate flex items-center gap-2">
                      {account.username}
                      {account.trial && (
                        <span className="text-[10px] uppercase tracking-wide px-1.5 py-0.5 rounded bg-amber-400/10 text-amber-300 border border-amber-300/25">Teste</span>
                      )}
                    </p>
                    <p className="text-xs text-text-muted mt-0.5 flex flex-wrap items-center gap-2">
                      <CalendarClock size={12} />
                      {account.trial
                        ? `teste até ${formatDateTime(account.endsAt)}`
                        : `expira em ${formatDate(account.expiresAt)}`}
                      <span className={`ml-1 px-2 py-0.5 rounded border text-[11px] ${statusColor}`}>{status}</span>
                      <span className="px-2 py-0.5 rounded border border-white/10 text-[11px]">
                        {account.screens} tela{account.screens > 1 ? "s" : ""} · {account.onlineScreens} em uso
                      </span>
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button onClick={() => patchAccount(account.id, { disabled: !account.disabled })} className="btn-ghost text-xs py-2 px-3" disabled={busy}>
                      {account.disabled ? <><CheckCircle2 size={14} /> Ativar</> : <><Ban size={14} /> Desativar</>}
                    </button>
                    <button onClick={() => removeAccount(account)} className="btn-ghost text-xs py-2 px-3 text-rose-300 hover:text-rose-200" disabled={busy}>
                      <Trash2 size={14} /> Excluir
                    </button>
                  </div>
                </div>

                <div className="mt-3 grid gap-2 sm:grid-cols-3">
                  <div className="flex items-center gap-2">
                    <input type="date" value={rowDate[account.id] ?? account.expiresAt}
                      onChange={(e) => setRowDate((p) => ({ ...p, [account.id]: e.target.value }))}
                      className="h-9 px-2 rounded-lg bg-white/5 border border-line text-xs text-white outline-none focus:border-brand/60 [color-scheme:dark]" />
                    <button onClick={() => patchAccount(account.id, { expiresAt: rowDate[account.id] ?? account.expiresAt })} className="btn-ghost text-xs py-1.5 px-3" disabled={busy}>
                      Salvar data
                    </button>
                  </div>
                  <div className="flex items-center gap-2">
                    <input value={rowPass[account.id] ?? ""} onChange={(e) => setRowPass((p) => ({ ...p, [account.id]: e.target.value }))}
                      placeholder="nova senha"
                      className="h-9 px-2 rounded-lg bg-white/5 border border-line text-xs text-white outline-none focus:border-brand/60 w-full max-w-[180px]" />
                    <button onClick={() => patchAccount(account.id, { password: rowPass[account.id] })} disabled={busy || !(rowPass[account.id] || "").trim()} className="btn-ghost text-xs py-1.5 px-3">
                      Trocar senha
                    </button>
                  </div>
                  <div className="flex items-center gap-2">
                    <select value={account.screens} onChange={(e) => patchAccount(account.id, { screens: Number(e.target.value) })} disabled={busy}
                      className="h-9 px-2 rounded-lg bg-white/5 border border-line text-xs text-white outline-none focus:border-brand/60">
                      {SCREEN_OPTIONS.map((n) => <option key={n} value={n} className="bg-bg-card">{n} tela{n > 1 ? "s" : ""}</option>)}
                    </select>
                    <button onClick={() => patchAccount(account.id, { clearDevices: true })} disabled={busy || account.onlineScreens === 0} className="btn-ghost text-xs py-1.5 px-3">
                      Sair de todas
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
