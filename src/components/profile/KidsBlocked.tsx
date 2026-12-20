"use client";
import Link from "next/link";
import { Baby } from "lucide-react";

export function KidsBlocked({
  title = "Conteúdo indisponível no perfil Kids",
  text = "Este conteúdo não faz parte da seleção infantil.",
}: {
  title?: string;
  text?: string;
}) {
  return (
    <div className="container-app pt-28 pb-20">
      <div className="surface mx-auto max-w-md p-8 text-center">
        <div className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-brand/15 text-brand-light">
          <Baby size={22} />
        </div>
        <h1 className="mt-4 font-display text-xl font-bold text-text">{title}</h1>
        <p className="mt-2 text-sm leading-relaxed text-text-muted">{text}</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link href="/inicio" className="btn-primary">Voltar ao início</Link>
          <Link href="/perfis" className="btn-ghost">Trocar de perfil</Link>
        </div>
      </div>
    </div>
  );
}
