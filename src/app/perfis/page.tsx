"use client";
import { Suspense, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Plus, Pencil, Lock, Baby, Check, Trash2, Loader2, LogOut, Upload, AlertCircle, ChevronLeft, Smile, ShieldCheck } from "lucide-react";
import { useProfile, type ProfileInfo } from "@/components/profile/ProfileProvider";
import { cn } from "@/lib/utils";
import { PRESET_AVATARS } from "@/lib/avatars";

// Redimensiona a foto escolhida para 256x256 (JPEG). Fica pequena para salvar no perfil.
async function resizeAvatar(file: File): Promise<string> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("Não foi possível ler a imagem."));
    reader.readAsDataURL(file);
  });
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error("Arquivo de imagem inválido."));
    el.src = dataUrl;
  });
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Não foi possível processar a imagem.");
  const min = Math.min(img.width, img.height);
  const sx = (img.width - min) / 2;
  const sy = (img.height - min) / 2;
  ctx.drawImage(img, sx, sy, min, min, 0, 0, size, size);
  for (const q of [0.82, 0.7, 0.55]) {
    const out = canvas.toDataURL("image/jpeg", q);
    if (out.length <= 170_000) return out;
  }
  return canvas.toDataURL("image/jpeg", 0.45);
}

type EditorState =
  | { mode: "create" }
  | { mode: "edit"; profile: ProfileInfo }
  | null;

function ProfilesInner() {
  const router = useRouter();
  const sp = useSearchParams();
  const { ready, loggedIn, profiles, active, limit, refresh } = useProfile();
  const rawNext = sp.get("next") || "/inicio";
  const next = rawNext.startsWith("/") && !rawNext.startsWith("//") && !rawNext.startsWith("/perfis") ? rawNext : "/inicio";

  const [managing, setManaging] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Senha do perfil privado.
  const [pinFor, setPinFor] = useState<ProfileInfo | null>(null);
  const [pin, setPin] = useState("");
  const [pinError, setPinError] = useState<string | null>(null);

  // Editor de perfil.
  const [editor, setEditor] = useState<EditorState>(null);
  const [name, setName] = useState("");
  const [avatar, setAvatar] = useState(PRESET_AVATARS[0]);
  const [kind, setKind] = useState<"adult" | "kids">("adult");
  const [pinEnabled, setPinEnabled] = useState(false);
  const [pinValue, setPinValue] = useState("");
  const [currentPin, setCurrentPin] = useState("");
  const [editorError, setEditorError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  function openCreate() {
    setEditor({ mode: "create" });
    setName("");
    setAvatar(PRESET_AVATARS[Math.floor(Math.random() * PRESET_AVATARS.length)]);
    setKind("adult");
    setPinEnabled(false);
    setPinValue("");
    setCurrentPin("");
    setEditorError(null);
  }

  function openEdit(p: ProfileInfo) {
    setEditor({ mode: "edit", profile: p });
    setName(p.name);
    setAvatar(p.avatar);
    setKind(p.kind);
    setPinEnabled(p.hasPin);
    setPinValue("");
    setCurrentPin("");
    setEditorError(null);
  }

  function clickProfile(p: ProfileInfo) {
    if (managing && canManage) { openEdit(p); return; }
    setError(null);
    if (p.hasPin) {
      setPinFor(p);
      setPin("");
      setPinError(null);
      return;
    }
    void selectProfile(p.id);
  }

  async function selectProfile(profileId: string, pinCode?: string) {
    setBusy(profileId);
    setPinError(null);
    setError(null);
    try {
      const res = await fetch("/api/profiles/select", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ profileId, pin: pinCode }),
      });
      const json = await res.json().catch(() => null);
      if (!json?.ok) {
        const msg = json?.error || "Não foi possível entrar no perfil.";
        if (pinCode !== undefined) setPinError(msg);
        else setError(msg);
        return;
      }
      await refresh();
      router.replace(next);
      router.refresh();
    } catch {
      if (pinCode !== undefined) setPinError("Falha de conexão. Tente de novo.");
      else setError("Falha de conexão. Tente de novo.");
    } finally {
      setBusy(null);
    }
  }

  async function submitPin(e: React.FormEvent) {
    e.preventDefault();
    if (!pinFor) return;
    await selectProfile(pinFor.id, pin);
  }

  async function pickFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) { setEditorError("Escolha um arquivo de imagem."); return; }
    setUploading(true);
    setEditorError(null);
    try {
      setAvatar(await resizeAvatar(file));
    } catch (err) {
      setEditorError(err instanceof Error ? err.message : "Não foi possível usar esta imagem.");
    } finally {
      setUploading(false);
    }
  }

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    if (!editor) return;
    setEditorError(null);
    const cleanName = name.trim();
    if (!cleanName) { setEditorError("Digite um nome para o perfil."); return; }
    if (pinEnabled && editor.mode === "create" && !/^\d{4,6}$/.test(pinValue)) {
      setEditorError("A senha do perfil deve ter de 4 a 6 números.");
      return;
    }
    if (pinEnabled && editor.mode === "edit" && pinValue && !/^\d{4,6}$/.test(pinValue)) {
      setEditorError("A senha do perfil deve ter de 4 a 6 números.");
      return;
    }
    setBusy("save");
    try {
      let res: Response;
      if (editor.mode === "create") {
        res = await fetch("/api/profiles", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name: cleanName, avatar, kind, pin: pinEnabled ? pinValue : undefined }),
        });
      } else {
        const p = editor.profile;
        const payload: Record<string, unknown> = { name: cleanName, avatar, kind };
        if (p.hasPin) payload.currentPin = currentPin;
        if (!pinEnabled) payload.pin = null;
        else if (pinValue) payload.pin = pinValue;
        res = await fetch(`/api/profiles/${p.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
      }
      const json = await res.json().catch(() => null);
      if (!json?.ok) {
        setEditorError(json?.error || "Não foi possível salvar o perfil.");
        return;
      }
      await refresh();
      setNotice(editor.mode === "create" ? `Perfil "${cleanName}" criado.` : `Perfil "${cleanName}" atualizado.`);
      setEditor(null);
    } catch {
      setEditorError("Falha de conexão. Tente de novo.");
    } finally {
      setBusy(null);
    }
  }

  async function removeProfile() {
    if (!editor || editor.mode !== "edit") return;
    const p = editor.profile;
    if (profiles.length <= 1) { setEditorError("Mantenha pelo menos um perfil na conta."); return; }
    if (!confirm(`Excluir o perfil "${p.name}"? O histórico dele não aparece mais.`)) return;
    setBusy("delete");
    setEditorError(null);
    try {
      const res = await fetch(`/api/profiles/${p.id}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(p.hasPin ? { currentPin } : {}),
      });
      const json = await res.json().catch(() => null);
      if (!json?.ok) { setEditorError(json?.error || "Não foi possível excluir o perfil."); return; }
      await refresh();
      setNotice(`Perfil "${p.name}" excluído.`);
      setEditor(null);
    } catch {
      setEditorError("Falha de conexão. Tente de novo.");
    } finally {
      setBusy(null);
    }
  }

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => {});
    router.replace("/login");
    router.refresh();
  }

  if (!ready) {
    return (
      <div className="min-h-screen grid place-items-center bg-bg text-text">
        <Loader2 size={28} className="animate-spin text-brand" />
      </div>
    );
  }

  if (!loggedIn) {
    return (
      <div className="min-h-screen grid place-items-center bg-bg px-4">
        <div className="text-center max-w-sm">
          { }
          <img src="/favicon.svg" alt="NyxPlayer" className="h-12 w-12 mx-auto rounded-xl mb-4" />
          <h1 className="font-display text-2xl font-extrabold text-text">Entre para escolher seu perfil</h1>
          <p className="mt-2 text-sm text-text-muted">Os perfis ficam dentro da sua conta NyxPlayer.</p>
          <Link href="/login" className="btn-primary mt-6 inline-flex">Entrar na conta</Link>
        </div>
      </div>
    );
  }

  const canAdd = profiles.length < limit;
  const canManage = active?.kind === "adult";

  return (
    <div className="relative min-h-screen bg-bg text-text">
      <div className="mx-auto flex min-h-screen w-full max-w-6xl flex-col px-4 py-8 sm:px-8">
        <header className="flex items-center justify-between gap-4">
          <Link href="/perfis" className="flex items-center gap-2.5" aria-label="NyxPlayer perfis">
            { }
            <img src="/favicon.svg" alt="NyxPlayer" className="h-9 w-9 rounded-lg" />
            <span className="font-display text-xl font-extrabold tracking-[-0.03em]">Nyx<span className="text-brand-light">Player</span></span>
          </Link>
          <button onClick={logout} className="btn-ghost text-[13px]">
            <LogOut size={15} /> Sair da conta
          </button>
        </header>

        <main className="flex flex-1 flex-col items-center justify-center py-10 sm:py-14">
          <p className="eyebrow text-brand-light">Perfis NyxPlayer</p>
          <h1 className="mt-3 text-center font-display text-3xl font-extrabold tracking-[-0.03em] sm:text-5xl">
            {managing ? "Gerenciar perfis" : "Quem está assistindo?"}
          </h1>
          <p className="mt-2 text-center text-sm text-text-muted">
            {profiles.length} de {limit} {limit === 1 ? "perfil" : "perfis"} do seu plano.
            {active ? ` Perfil ativo agora: ${active.name}.` : ""}
          </p>

          {error && (
            <p className="mt-5 flex items-center gap-2 rounded-xl border border-rose-500/25 bg-rose-500/10 px-4 py-2.5 text-sm text-rose-200">
              <AlertCircle size={15} /> {error}
            </p>
          )}
          {notice && (
            <p className="mt-5 flex items-center gap-2 rounded-xl border border-emerald-400/25 bg-emerald-400/10 px-4 py-2.5 text-sm text-emerald-200">
              <Check size={15} /> {notice}
            </p>
          )}

          <div className="mt-10 grid w-full max-w-3xl grid-cols-2 gap-x-5 gap-y-7 sm:grid-cols-3 sm:gap-x-8 lg:grid-cols-4">
            {profiles.map((p) => {
              const isActive = active?.id === p.id;
              return (
                <div key={p.id} className="flex flex-col items-center">
                  <button
                    type="button"
                    onClick={() => clickProfile(p)}
                    disabled={busy === p.id}
                    className="group relative w-full max-w-[168px]"
                    aria-label={`${p.name}${p.hasPin ? " (perfil privado)" : ""}`}
                  >
                    <div className={cn(
                      "relative aspect-square overflow-hidden rounded-2xl bg-bg-card ring-2 transition-colors",
                      isActive ? "ring-brand" : "ring-line group-hover:ring-brand/60",
                      "group-focus-visible:ring-brand"
                    )}>
                      { }
                      <img src={p.avatar} alt={p.name} className="h-full w-full object-cover" />
                      {p.kind === "kids" && (
                        <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-md bg-brand px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-bg">
                          <Baby size={11} /> Kids
                        </span>
                      )}
                      {p.hasPin && (
                        <span className="absolute right-2 top-2 grid h-7 w-7 place-items-center rounded-full bg-black/65 text-white ring-1 ring-white/20 backdrop-blur">
                          <Lock size={13} />
                        </span>
                      )}
                      {managing && (
                        <span className="absolute inset-0 grid place-items-center bg-black/55 opacity-0 transition group-hover:opacity-100">
                          <span className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-xs font-bold text-black"><Pencil size={13} /> Editar</span>
                        </span>
                      )}
                      {busy === p.id && (
                        <span className="absolute inset-0 grid place-items-center bg-black/60"><Loader2 size={22} className="animate-spin" /></span>
                      )}
                    </div>
                    <p className={cn("mt-3 truncate text-center font-display text-[15px] font-semibold", isActive ? "text-brand-light" : "text-text group-hover:text-brand-light")}>{p.name}</p>
                    {isActive && <p className="mt-0.5 text-center text-[11px] text-text-dim">Perfil atual</p>}
                  </button>
                </div>
              );
            })}

            {canAdd && canManage && (
              <div className="flex flex-col items-center">
                <button
                  type="button"
                  onClick={openCreate}
                  className="group w-full max-w-[168px]"
                  aria-label="Adicionar perfil"
                >
                  <div className="grid aspect-square place-items-center rounded-2xl border-2 border-dashed border-line bg-bg-card/50 text-text-muted transition-colors group-hover:border-brand/60 group-hover:bg-bg-hover group-hover:text-text">
                    <span className="grid h-12 w-12 place-items-center rounded-full bg-bg-hover transition-colors group-hover:bg-brand group-hover:text-bg">
                      <Plus size={24} />
                    </span>
                  </div>
                  <p className="mt-3 text-center font-display text-[15px] font-semibold text-text-muted group-hover:text-text">Adicionar perfil</p>
                </button>
              </div>
            )}
          </div>

          {canManage ? (
            <button
              type="button"
              onClick={() => { setManaging((v) => !v); setNotice(null); setError(null); }}
              className="btn-ghost mt-10 px-6 py-2.5"
            >
              {managing ? <><Check size={16} /> Concluir</> : <><Pencil size={15} /> Gerenciar perfis</>}
            </button>
          ) : (
            <p className="mt-10 max-w-md text-center text-xs text-text-dim">
              {active?.kind === "kids"
                ? "Perfil infantil ativo: para gerenciar perfis, entre em um perfil adulto."
                : "Escolha um perfil para entrar."}
            </p>
          )}
          {!managing && profiles.length > 0 && (
            <p className="mt-3 text-xs text-text-dim">Clique no seu perfil para entrar. Perfis com cadeado pedem senha.</p>
          )}
        </main>
      </div>

      {/* Modal: senha do perfil privado */}
      {pinFor && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/75 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label={`Senha do perfil ${pinFor.name}`}>
          <form onSubmit={submitPin} className="w-full max-w-sm rounded-[14px] border border-line bg-bg-card p-6 shadow-2xl animate-popIn">
            { }
            <img src={pinFor.avatar} alt={pinFor.name} className="mx-auto h-20 w-20 rounded-2xl object-cover ring-2 ring-line" />
            <h3 className="mt-4 text-center font-display text-xl font-bold">{pinFor.name}</h3>
            <p className="mt-1 flex items-center justify-center gap-1.5 text-center text-sm text-text-muted"><Lock size={13} /> Perfil privado. Digite a senha.</p>
            <input
              type="password"
              inputMode="numeric"
              autoComplete="off"
              autoFocus
              maxLength={6}
              value={pin}
              onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 6))}
              placeholder="••••"
              className="input mt-5 h-12 text-center text-2xl tracking-[0.5em]"
            />
            {pinError && <p className="mt-3 flex items-center gap-1.5 text-sm text-rose-300"><AlertCircle size={14} /> {pinError}</p>}
            <div className="mt-5 flex gap-2">
              <button type="button" onClick={() => setPinFor(null)} className="btn-ghost flex-1 justify-center">Cancelar</button>
              <button type="submit" disabled={busy === pinFor.id || pin.length < 4} className="btn-primary flex-1 justify-center">
                {busy === pinFor.id ? <Loader2 size={16} className="animate-spin" /> : <Lock size={15} />} Entrar
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal: criar / editar perfil */}
      {editor && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/80 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label={editor.mode === "create" ? "Criar perfil" : "Editar perfil"}>
          <form onSubmit={saveProfile} className="mx-auto my-6 w-full max-w-2xl rounded-[14px] border border-line bg-bg-card p-5 shadow-2xl animate-popIn sm:p-7">
            <div className="flex items-center justify-between gap-3">
              <h3 className="font-display text-xl font-bold sm:text-2xl">{editor.mode === "create" ? "Criar perfil" : "Editar perfil"}</h3>
              <button type="button" onClick={() => setEditor(null)} className="btn-icon" aria-label="Fechar">✕</button>
            </div>

            <div className="mt-6 grid gap-6 sm:grid-cols-[132px_minmax(0,1fr)]">
              {/* Prévia */}
              <div className="flex flex-col items-center gap-3">
                <div className="relative h-28 w-28 overflow-hidden rounded-2xl bg-bg-hover ring-2 ring-line">
                  { }
                  <img src={avatar} alt="Foto do perfil" className="h-full w-full object-cover" />
                  {kind === "kids" && (
                    <span className="absolute left-1.5 top-1.5 inline-flex items-center gap-0.5 rounded-md bg-brand px-1.5 py-0.5 text-[9px] font-extrabold uppercase text-bg"><Baby size={9} /> Kids</span>
                  )}
                </div>
                <button type="button" onClick={() => fileRef.current?.click()} disabled={uploading} className="btn-ghost px-3 py-1.5 text-xs">
                  {uploading ? <Loader2 size={13} className="animate-spin" /> : <Upload size={13} />} Enviar foto
                </button>
                <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={pickFile} />
                <p className="text-center text-[11px] text-text-dim">JPG, PNG ou WebP. A foto é cortada em quadrado.</p>
              </div>

              <div className="space-y-5">
                <label className="block">
                  <span className="text-xs font-medium text-text-muted">Nome do perfil</span>
                  <input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    maxLength={20}
                    required
                    autoFocus
                    placeholder="Ex.: Ana, João, Pequenos"
                    className="input mt-1.5 h-11"
                  />
                </label>

                {/* Fotos prontas */}
                <div>
                  <span className="text-xs font-medium text-text-muted">Fotos prontas</span>
                  <div className="mt-2 grid grid-cols-5 gap-2">
                    {PRESET_AVATARS.map((a) => (
                      <button
                        key={a}
                        type="button"
                        onClick={() => setAvatar(a)}
                        className={cn(
                          "relative aspect-square overflow-hidden rounded-xl bg-bg-hover ring-2 transition-colors",
                          avatar === a ? "ring-brand" : "ring-transparent hover:ring-line"
                        )}
                        aria-label={`Escolher foto ${a.split("/").pop()?.replace(".svg", "")}`}
                      >
                        { }
                        <img src={a} alt="" className="h-full w-full object-cover" />
                        {avatar === a && (
                          <span className="absolute right-1 top-1 grid h-5 w-5 place-items-center rounded-full bg-brand text-bg"><Check size={12} /></span>
                        )}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Tipo de perfil */}
                <div>
                  <span className="text-xs font-medium text-text-muted">Tipo de perfil</span>
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setKind("adult")}
                      className={cn(
                        "flex items-center gap-2 rounded-xl border px-3.5 py-3 text-left text-sm transition-colors",
                        kind === "adult" ? "border-brand bg-brand/10 text-text" : "border-line text-text-muted hover:bg-bg-hover hover:text-text"
                      )}
                    >
                      <Smile size={18} className="shrink-0" />
                      <span><span className="block font-semibold">Normal</span><span className="block text-[11px] text-text-dim">Catálogo completo</span></span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setKind("kids")}
                      className={cn(
                        "flex items-center gap-2 rounded-xl border px-3.5 py-3 text-left text-sm transition-colors",
                        kind === "kids" ? "border-brand bg-brand/10 text-text" : "border-line text-text-muted hover:bg-bg-hover hover:text-text"
                      )}
                    >
                      <Baby size={18} className={cn("shrink-0", kind === "kids" ? "text-brand-light" : "")} />
                      <span><span className="block font-semibold">Kids</span><span className="block text-[11px] text-text-dim">Só conteúdo infantil e familiar</span></span>
                    </button>
                  </div>
                </div>

                {/* Perfil privado */}
                <div className="rounded-xl border border-line bg-bg-card p-3.5">
                  <label className="flex items-start justify-between gap-4">
                    <span>
                      <span className="flex items-center gap-2 text-sm font-medium text-text"><ShieldCheck size={15} className="text-brand-light" /> Perfil privado</span>
                      <span className="mt-0.5 block text-xs text-text-muted">Pede uma senha de 4 a 6 números para entrar neste perfil.</span>
                    </span>
                    <input
                      type="checkbox"
                      checked={pinEnabled}
                      onChange={(e) => { setPinEnabled(e.target.checked); if (!e.target.checked) setPinValue(""); }}
                      className="mt-1 h-5 w-5 shrink-0 accent-[rgb(var(--c-brand))]"
                    />
                  </label>
                  {editor.mode === "edit" && editor.profile.hasPin && (
                    <label className="mt-3 block">
                      <span className="text-[11px] text-text-muted">Senha atual</span>
                      <input
                        type="password"
                        inputMode="numeric"
                        maxLength={6}
                        value={currentPin}
                        onChange={(e) => setCurrentPin(e.target.value.replace(/\D/g, "").slice(0, 6))}
                        placeholder="Confirme para alterar este perfil"
                        className="input mt-1 h-10"
                      />
                    </label>
                  )}
                  {pinEnabled && (
                    <div className="mt-3">
                      <label className="block">
                        <span className="text-[11px] text-text-muted">
                          {editor.mode === "edit" && editor.profile.hasPin ? "Nova senha (opcional)" : "Senha do perfil"}
                        </span>
                        <input
                          type="password"
                          inputMode="numeric"
                          maxLength={6}
                          value={pinValue}
                          onChange={(e) => setPinValue(e.target.value.replace(/\D/g, "").slice(0, 6))}
                          placeholder="4 a 6 números"
                          className="input mt-1 h-10 tracking-[0.3em]"
                        />
                      </label>
                    </div>
                  )}
                </div>

                {editorError && (
                  <p className="flex items-start gap-2 rounded-lg border border-rose-500/25 bg-rose-500/10 p-3 text-sm text-rose-200">
                    <AlertCircle size={15} className="mt-0.5 shrink-0" /> {editorError}
                  </p>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  {editor.mode === "edit" ? (
                    <button type="button" onClick={removeProfile} disabled={busy === "delete" || profiles.length <= 1} className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm text-rose-300 transition-colors hover:bg-rose-500/10 disabled:opacity-40" title={profiles.length <= 1 ? "Mantenha pelo menos um perfil" : undefined}>
                      {busy === "delete" ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />} Excluir perfil
                    </button>
                  ) : <span />}
                  <div className="flex gap-2">
                    <button type="button" onClick={() => setEditor(null)} className="btn-ghost justify-center">Cancelar</button>
                    <button type="submit" disabled={busy === "save" || uploading} className="btn-primary justify-center">
                      {busy === "save" ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />}
                      {editor.mode === "create" ? "Criar perfil" : "Salvar"}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* volta para o site logado, se houver perfil ativo */}
      {active && !managing && (
        <Link href={next} className="fixed bottom-5 left-1/2 z-10 -translate-x-1/2 inline-flex items-center gap-1.5 rounded-full border border-line bg-bg-card/90 px-4 py-2 text-xs text-text-muted backdrop-blur transition-colors hover:text-text">
          <ChevronLeft size={14} /> Continuar como {active.name}
        </Link>
      )}
    </div>
  );
}

export default function ProfilesPage() {
  return (
    <Suspense fallback={<div className="min-h-screen grid place-items-center bg-bg text-text"><Loader2 size={28} className="animate-spin text-brand" /></div>}>
      <ProfilesInner />
    </Suspense>
  );
}
