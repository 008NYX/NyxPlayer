import Link from "next/link";
import { ArrowLeft, MessageCircle } from "lucide-react";
import { contact, whatsappLink } from "@/config/site";

export type LegalSection = {
  title: string;
  paragraphs?: string[];
  items?: string[];
};

interface LegalPageProps {
  eyebrow: string;
  title: string;
  description: string;
  updatedAt: string;
  sections: LegalSection[];
  contactMessage: string;
  otherPage: { href: string; label: string };
}

export function LegalPage({ eyebrow, title, description, updatedAt, sections, contactMessage, otherPage }: LegalPageProps) {
  return (
    <div className="container-app max-w-4xl pt-28 pb-20">
      <Link
        href="/"
        className="mb-7 inline-flex items-center gap-1.5 text-[12.5px] font-medium text-text-muted transition-colors hover:text-text"
      >
        <ArrowLeft size={14} /> Voltar ao início
      </Link>

      <p className="eyebrow mb-2 text-brand-light">{eyebrow}</p>
      <h1 className="page-title">{title}</h1>
      <p className="page-sub mt-3">{description}</p>
      <p className="mt-3 text-xs text-text-dim">Última atualização: {updatedAt}</p>

      <div className="mt-8 space-y-5">
        {sections.map((section) => (
          <section key={section.title} className="surface p-6 sm:p-7">
            <h2 className="font-display text-lg font-bold tracking-[-0.02em] text-text">{section.title}</h2>
            {section.paragraphs?.map((paragraph) => (
              <p key={paragraph} className="mt-3 text-[13.5px] leading-relaxed text-text-muted">
                {paragraph}
              </p>
            ))}
            {section.items && section.items.length > 0 && (
              <ul className="mt-3 space-y-2 text-[13.5px] leading-relaxed text-text-muted">
                {section.items.map((item) => (
                  <li key={item} className="flex gap-2.5">
                    <span className="mt-[7px] h-1 w-1 shrink-0 rounded-full bg-brand-light" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        ))}

        <section className="surface p-6 sm:p-7">
          <h2 className="font-display text-lg font-bold tracking-[-0.02em] text-text">Dúvidas ou solicitações</h2>
          <p className="mt-3 text-[13.5px] leading-relaxed text-text-muted">
            Fale com o NyxPlayer pelo WhatsApp <strong className="font-semibold text-text">{contact.whatsappDisplay}</strong>.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <a
              href={whatsappLink(contactMessage)}
              target="_blank"
              rel="noreferrer noopener"
              className="btn-primary justify-center text-sm"
            >
              <MessageCircle size={15} /> Falar no WhatsApp
            </a>
            <Link href={otherPage.href} className="btn-ghost justify-center text-sm">
              {otherPage.label}
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
