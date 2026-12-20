import Link from 'next/link';
import {
  Film,
  Clapperboard,
  Tv,
  MessageCircle,
  Check,
  ArrowRight,
  Download,
  Smartphone,
  Languages,
  Monitor,
  Baby,
  CircleHelp,
  ChevronDown,
} from 'lucide-react';
import { site, plans, contact, whatsappLink } from '@/config/site';

const features = [
  {
    icon: Film,
    title: 'Filmes',
    text: 'Lançamentos, clássicos e títulos dublados ou legendados para assistir quando quiser.',
  },
  {
    icon: Clapperboard,
    title: 'Séries, animes e doramas',
    text: 'Temporadas completas, episódios organizados e troca automática de fonte quando necessário.',
  },
  {
    icon: Tv,
    title: 'Canais ao vivo',
    text: 'Canais de esportes, notícias, filmes e TV aberta direto no player, sem instalar nada.',
  },
  {
    icon: Baby,
    title: 'Perfil kids',
    text: 'Tema infantil próprio e catálogo selecionado apenas com títulos até 12 anos, com PIN opcional.',
  },
];

const steps = [
  { n: '01', title: 'Escolha seu plano', text: 'Fale com a equipe no WhatsApp e informe o período e a quantidade de telas.' },
  { n: '02', title: 'Receba o acesso', text: 'Você recebe usuário e senha prontos, com a data de validade do plano.' },
  { n: '03', title: 'Entre e assista', text: 'Use no navegador, no celular, no computador ou nos aplicativos para Android e TV.' },
];

const faq = [
  {
    q: 'Em quais aparelhos o NyxPlayer funciona?',
    a: 'No navegador do celular, tablet ou computador e nos aplicativos Android para celular/tablet e TV Box/Android TV. Os aplicativos usam a mesma conta e o mesmo catálogo do site.',
  },
  {
    q: 'Como recebo meu login?',
    a: 'O plano é combinado pelo WhatsApp. Após a confirmação, você recebe usuário e senha com a data de validade do acesso.',
  },
  {
    q: 'Tem dublagem em português?',
    a: 'O player prioriza o áudio dublado quando disponível e já deixa a legenda em português ativada por padrão. Nem todo título possui dublagem; use o filtro "Só dublados" no catálogo.',
  },
  {
    q: 'Como funciona o perfil kids?',
    a: 'O perfil infantil tem tema próprio e mostra somente filmes, séries e animes com classificação até 12 anos. Canais e doramas ficam indisponíveis nesse perfil, e a troca pode ser protegida com PIN.',
  },
  {
    q: 'Como faço para contratar ou tirar dúvidas?',
    a: 'Fale pelo WhatsApp usando os botões desta página. O suporte humano atende planos, pagamento, acesso e problemas de reprodução.',
  },
];

export default function Landing() {
  const heroMessage = 'Olá! Quero contratar o NyxPlayer. Pode me passar os valores?';

  return (
    <div className="min-h-screen bg-bg text-text">
      <header className="sticky top-0 z-50 border-b border-line bg-bg/95 backdrop-blur-md">
        <div className="container-app flex h-16 items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2.5" aria-label="NyxPlayer">
            <img src="/favicon.svg" alt="" width={32} height={32} className="h-8 w-8 rounded-[9px]" />
            <span className="font-display text-[19px] font-extrabold tracking-[-0.03em] text-text">
              Nyx<span className="text-brand-light">Player</span>
            </span>
          </Link>

          <nav className="hidden items-center gap-6 text-[13px] font-medium text-text-muted lg:flex" aria-label="Seções da página">
            <a href="#conteudo" className="transition-colors hover:text-text">Conteúdo</a>
            <a href="#planos" className="transition-colors hover:text-text">Planos</a>
            <a href="#como-funciona" className="transition-colors hover:text-text">Como funciona</a>
            <a href="#apps" className="transition-colors hover:text-text">Aplicativos</a>
            <a href="#duvidas" className="transition-colors hover:text-text">Dúvidas</a>
          </nav>

          <div className="flex items-center gap-2">
            <Link href="/login" className="btn-ghost h-9 px-3.5 text-[13px]">Entrar</Link>
            <a
              href={whatsappLink(heroMessage)}
              target="_blank"
              rel="noreferrer noopener"
              className="btn-primary h-9 px-3.5 text-[13px]"
            >
              <MessageCircle size={15} />
              Assinar
            </a>
          </div>
        </div>
      </header>

      <main>
        <section className="border-b border-line">
          <div className="container-app grid items-center gap-12 py-14 md:py-20 lg:grid-cols-12 lg:gap-14">
            <div className="lg:col-span-6">
              <p className="eyebrow inline-flex items-center gap-2 text-brand-light">
                <span className="h-1.5 w-1.5 rounded-full bg-brand-light" />
                Streaming completo em HD e 4K
              </p>

              <h1 className="mt-5 max-w-2xl font-display text-4xl font-extrabold leading-[1.05] tracking-[-0.04em] text-text sm:text-5xl xl:text-[3.65rem]">
                Filmes, séries e TV ao vivo em uma única assinatura.
              </h1>

              <p className="mt-5 max-w-xl text-[15px] leading-relaxed text-text-muted sm:text-base">
                Todo o entretenimento da sua família em um só lugar: catálogo completo, canais ao vivo,
                perfis separados e suporte direto pelo WhatsApp.
              </p>

              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <a
                  href={whatsappLink(heroMessage)}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="btn-primary justify-center px-6 py-3 text-[15px]"
                >
                  <MessageCircle size={17} />
                  Assinar pelo WhatsApp
                </a>
                <a href="#planos" className="btn-ghost justify-center px-6 py-3 text-[15px]">
                  Ver planos
                  <ArrowRight size={16} />
                </a>
              </div>

              <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2.5 text-[13px] text-text-muted">
                {['Catálogo completo', 'Acesso em vários aparelhos', 'Suporte no WhatsApp'].map((item) => (
                  <li key={item} className="inline-flex items-center gap-2">
                    <Check size={15} className="text-brand-light" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>

            <div className="lg:col-span-6">
              <div className="mx-auto max-w-[680px] rounded-[16px] border border-line bg-bg-card p-2">
                <div className="relative aspect-video overflow-hidden rounded-[10px] border border-line bg-black">
                  <img
                    src="/bg/cinema.jpg"
                    alt="Sala de cinema com poltronas vermelhas e tela iluminada"
                    className="h-full w-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/25 to-black/30" />

                  <div className="absolute inset-x-0 top-0 flex items-center justify-between gap-3 p-3 md:p-4">
                    <span className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-black/45 px-2.5 py-1.5 text-[11px] font-semibold text-white">
                      <img src="/favicon.svg" alt="" width={16} height={16} className="h-4 w-4 rounded" />
                      NyxPlayer
                    </span>
                    <span className="hidden items-center gap-1.5 rounded-md border border-white/15 bg-black/45 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-white/85 sm:inline-flex">
                      <span className="h-1.5 w-1.5 rounded-full bg-brand-light" />
                      Catálogo completo
                    </span>
                  </div>

                  <div className="absolute inset-x-0 bottom-0 p-4 md:p-6">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-white/70">
                      Um só acesso
                    </p>
                    <p className="mt-1.5 max-w-md font-display text-lg font-bold leading-snug text-white md:text-2xl">
                      Filmes, séries, animes, doramas e canais ao vivo
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {['Full HD e 4K', 'Dublado e legendado', 'Perfis kids'].map((tag) => (
                        <span key={tag} className="rounded-md border border-white/15 bg-black/45 px-2 py-1 text-[11px] text-white/85">
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <div className="mx-auto mt-4 grid max-w-[680px] grid-cols-3 gap-2 text-center">
                {[
                  { icon: Smartphone, label: 'Celular e tablet' },
                  { icon: Monitor, label: 'Computador' },
                  { icon: Tv, label: 'TV Box e Android TV' },
                ].map((item) => (
                  <div key={item.label} className="flex flex-col items-center gap-2 rounded-[12px] border border-line bg-bg-card px-2 py-3">
                    <item.icon size={17} className="text-brand-light" />
                    <span className="text-[11px] font-medium text-text-muted sm:text-xs">{item.label}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section id="conteudo" className="container-app scroll-mt-20 py-16 md:py-20">
          <div className="max-w-2xl">
            <p className="eyebrow text-brand-light">Conteúdo</p>
            <h2 className="section-title mt-3 text-2xl sm:text-3xl">Um catálogo para cada momento.</h2>
            <p className="page-sub mt-3">
              Filmes e séries para a noite, desenhos e animes para as crianças e canais ao vivo para acompanhar o dia.
            </p>
          </div>

          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {features.map((f) => (
              <div key={f.title} className="surface p-6">
                <span className="grid h-10 w-10 place-items-center rounded-[10px] border border-brand/25 bg-brand/10">
                  <f.icon size={19} className="text-brand-light" />
                </span>
                <h3 className="mt-4 font-display text-[17px] font-bold text-text">{f.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-text-muted">{f.text}</p>
              </div>
            ))}
          </div>

          <div className="mt-4 flex flex-col gap-4 rounded-[14px] border border-line bg-bg-card p-5 sm:flex-row sm:items-center sm:justify-between md:p-6">
            <div className="flex items-start gap-4">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-[10px] border border-line bg-bg-hover">
                <Languages size={19} className="text-text-muted" />
              </span>
              <div>
                <h3 className="font-display text-[17px] font-bold text-text">Dublagem e legenda em português</h3>
                <p className="mt-1 max-w-2xl text-sm leading-relaxed text-text-muted">
                  O player prioriza faixas dubladas quando disponíveis e já abre com a legenda em português ativada por padrão.
                </p>
              </div>
            </div>
            <Link href="/login" className="btn-ghost shrink-0 justify-center">
              Entrar na conta
              <ArrowRight size={15} />
            </Link>
          </div>
        </section>

        <section id="planos" className="scroll-mt-20 border-y border-line bg-bg-soft py-16 md:py-20">
          <div className="container-app">
            <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
              <div className="max-w-2xl">
                <p className="eyebrow text-brand-light">Planos</p>
                <h2 className="section-title mt-3 text-2xl sm:text-3xl">Escolha por quanto tempo quer assistir.</h2>
                <p className="page-sub mt-3">
                  Quanto maior o período, menor o valor mensal. Todos os planos incluem catálogo completo e canais ao vivo.
                </p>
              </div>
              <p className="max-w-xs text-xs leading-relaxed text-text-dim md:text-right">
                O plano de 2 meses é o mais vendido. Pagamento e liberação combinados pelo WhatsApp.
              </p>
            </div>

            <div className="mt-10 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {plans.map((plan) => (
                <div
                  key={plan.id}
                  className={`relative flex flex-col rounded-[14px] border bg-bg-card p-6 ${
                    plan.highlight ? 'border-brand/60' : 'border-line'
                  }`}
                >
                  {plan.badge && (
                    <span
                      className={`absolute -top-3 left-6 rounded-md px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.1em] ${
                        plan.highlight
                          ? 'bg-brand text-white'
                          : 'border border-line bg-bg-card text-text-muted'
                      }`}
                    >
                      {plan.badge}
                    </span>
                  )}

                  <div className="flex items-start justify-between gap-3">
                    <h3 className="text-sm font-bold uppercase tracking-[0.08em] text-text">{plan.name}</h3>
                    {plan.discount && (
                      <span className="whitespace-nowrap rounded-md border border-brand/30 bg-brand/10 px-2 py-0.5 text-[11px] font-semibold text-brand-light">
                        {plan.discount}
                      </span>
                    )}
                  </div>

                  <p className="mt-4 font-display text-[2.1rem] font-extrabold tracking-[-0.04em] text-text">{plan.price}</p>
                  <p className="mt-1 text-sm text-text-muted">{plan.monthly}</p>
                  {plan.save && <p className="mt-1.5 text-xs text-emerald-400">{plan.save}</p>}

                  <div className="my-5 h-px bg-line" />

                  <ul className="flex-1 space-y-2.5 text-sm text-text-muted">
                    {plan.features.map((f) => (
                      <li key={f} className="flex items-start gap-2">
                        <Check size={15} className="mt-0.5 shrink-0 text-brand-light" />
                        {f}
                      </li>
                    ))}
                  </ul>

                  <a
                    href={whatsappLink(`Olá! Quero contratar o plano ${plan.name} do NyxPlayer.`)}
                    target="_blank"
                    rel="noreferrer noopener"
                    className={`mt-6 justify-center ${plan.highlight ? 'btn-primary' : 'btn-ghost'}`}
                  >
                    <MessageCircle size={15} />
                    Contratar
                  </a>
                </div>
              ))}
            </div>

            <p className="mt-6 text-xs leading-relaxed text-text-dim">
              O valor mensal exibido é apenas uma comparação entre os períodos. O acesso é liberado com usuário e senha após a confirmação do plano.
            </p>
          </div>
        </section>

        <section id="como-funciona" className="container-app scroll-mt-20 py-16 md:py-20">
          <div className="max-w-2xl">
            <p className="eyebrow text-brand-light">Como funciona</p>
            <h2 className="section-title mt-3 text-2xl sm:text-3xl">Do primeiro contato à primeira reprodução.</h2>
          </div>

          <div className="mt-10 grid overflow-hidden rounded-[14px] border border-line bg-line md:grid-cols-3">
            {steps.map((step) => (
              <div key={step.n} className="bg-bg-card p-6 md:p-7">
                <span className="font-display text-sm font-bold tracking-[0.08em] text-brand-light">{step.n}</span>
                <h3 className="mt-3 font-display text-lg font-bold text-text">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-text-muted">{step.text}</p>
              </div>
            ))}
          </div>
        </section>

        <section id="apps" className="border-y border-line bg-bg-soft scroll-mt-20 py-16 md:py-20">
          <div className="container-app">
            <div className="max-w-2xl">
              <p className="eyebrow text-brand-light">Aplicativos</p>
              <h2 className="section-title mt-3 text-2xl sm:text-3xl">Instale no celular ou na TV.</h2>
              <p className="page-sub mt-3">
                Os dois aplicativos usam a mesma conta e o mesmo catálogo do site. Escolha o aparelho.
              </p>
            </div>

            <div className="mt-8 grid gap-4 md:grid-cols-2">
              <div className="surface flex flex-col justify-between gap-6 p-6 md:p-7">
                <div>
                  <div className="flex items-center gap-3">
                    <span className="grid h-10 w-10 place-items-center rounded-[10px] border border-brand/25 bg-brand/10 text-brand-light">
                      <Smartphone size={19} />
                    </span>
                    <h3 className="font-display text-xl font-bold text-text">Android — celular e tablet</h3>
                  </div>
                  <p className="mt-4 text-sm leading-relaxed text-text-muted">
                    Tela cheia, som e rotação livre. Instale o arquivo APK e abra pelo ícone do NyxPlayer.
                  </p>
                </div>
                <a href="/downloads/NyxPlayer.apk" download className="btn-primary justify-center">
                  <Download size={16} />
                  Baixar APK do celular
                </a>
              </div>

              <div className="surface flex flex-col justify-between gap-6 p-6 md:p-7">
                <div>
                  <div className="flex items-center gap-3">
                    <span className="grid h-10 w-10 place-items-center rounded-[10px] border border-line bg-bg-hover text-text-muted">
                      <Tv size={19} />
                    </span>
                    <h3 className="font-display text-xl font-bold text-text">TV Box e Android TV</h3>
                  </div>
                  <p className="mt-4 text-sm leading-relaxed text-text-muted">
                    Abre direto na lista de apps da TV. Navegue com as setas do controle e confirme com OK.
                  </p>
                </div>
                <a href="/downloads/NyxPlayer-TV.apk" download className="btn-ghost justify-center">
                  <Download size={16} />
                  Baixar APK da TV
                </a>
              </div>
            </div>

            <p className="mt-4 text-xs leading-relaxed text-text-dim">
              No celular pode aparecer o aviso de instalação de fonte desconhecida. É normal em APK fora da loja: autorize a instalação.
            </p>
          </div>
        </section>

        <section id="duvidas" className="container-app scroll-mt-20 py-16 md:py-20">
          <div className="grid gap-10 lg:grid-cols-12 lg:gap-14">
            <div className="lg:col-span-5">
              <p className="eyebrow text-brand-light">Dúvidas</p>
              <h2 className="section-title mt-3 text-2xl sm:text-3xl">Perguntas frequentes.</h2>
              <p className="page-sub mt-3 max-w-md">
                Não encontrou o que procurava? Fale direto com o suporte pelo WhatsApp.
              </p>
              <a
                href={whatsappLink('Olá! Tenho uma dúvida sobre o NyxPlayer.')}
                target="_blank"
                rel="noreferrer noopener"
                className="btn-ghost mt-6"
              >
                <CircleHelp size={16} />
                Tirar dúvida no WhatsApp
              </a>
            </div>

            <div className="divide-y divide-line rounded-[14px] border border-line bg-bg-card lg:col-span-7">
              {faq.map((item) => (
                <details key={item.q} className="group">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 text-left text-[15px] font-semibold text-text [&::-webkit-details-marker]:hidden">
                    {item.q}
                    <ChevronDown size={17} className="shrink-0 text-text-muted transition-transform group-open:rotate-180" />
                  </summary>
                  <p className="px-5 pb-5 text-sm leading-relaxed text-text-muted">{item.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section className="container-app pb-16 md:pb-20">
          <div className="surface flex flex-col gap-6 p-7 md:flex-row md:items-center md:justify-between md:p-9">
            <div>
              <p className="eyebrow text-brand-light">NyxPlayer</p>
              <h2 className="mt-2 font-display text-2xl font-extrabold tracking-[-0.03em] text-text sm:text-3xl">
                Pronto para começar?
              </h2>
              <p className="mt-2 max-w-xl text-sm leading-relaxed text-text-muted">
                Fale com a equipe no WhatsApp, escolha seu plano e receba o acesso no mesmo dia.
              </p>
            </div>
            <div className="flex shrink-0 flex-col gap-2 sm:flex-row">
              <a
                href={whatsappLink(heroMessage)}
                target="_blank"
                rel="noreferrer noopener"
                className="btn-primary justify-center"
              >
                <MessageCircle size={16} />
                Chamar no WhatsApp
              </a>
              <Link href="/login" className="btn-ghost justify-center">
                Já tenho conta
                <ArrowRight size={15} />
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-line bg-bg-soft">
        <div className="container-app grid gap-8 py-10 md:grid-cols-12">
          <div className="md:col-span-5">
            <Link href="/" className="flex items-center gap-2.5" aria-label="NyxPlayer">
              <img src="/favicon.svg" alt="" width={32} height={32} className="h-8 w-8 rounded-[9px]" />
              <span className="font-display text-lg font-extrabold tracking-[-0.03em] text-text">
                Nyx<span className="text-brand-light">Player</span>
              </span>
            </Link>
            <p className="mt-3 max-w-sm text-[13px] leading-relaxed text-text-muted">{site.description}</p>
          </div>

          <div className="md:col-span-3">
            <p className="eyebrow mb-3">Navegar</p>
            <ul className="space-y-2 text-[13px] text-text-muted">
              <li><a href="#conteudo" className="transition-colors hover:text-text">Conteúdo</a></li>
              <li><a href="#planos" className="transition-colors hover:text-text">Planos</a></li>
              <li><a href="#apps" className="transition-colors hover:text-text">Aplicativos</a></li>
              <li><a href="#duvidas" className="transition-colors hover:text-text">Dúvidas</a></li>
            </ul>
          </div>

          <div className="md:col-span-4">
            <p className="eyebrow mb-3">Atendimento</p>
            <ul className="space-y-2 text-[13px] text-text-muted">
              <li>WhatsApp: {contact.whatsappDisplay}</li>
              <li><a href={whatsappLink(heroMessage)} target="_blank" rel="noreferrer noopener" className="transition-colors hover:text-text">Contratar um plano</a></li>
              <li><Link href="/login" className="transition-colors hover:text-text">Área do assinante</Link></li>
            </ul>
          </div>
        </div>

        <div className="border-t border-line">
          <div className="container-app flex flex-col gap-2 py-5 text-[11px] text-text-dim sm:flex-row sm:items-center sm:justify-between">
            <span>© {new Date().getFullYear()} {site.name}. Todos os direitos reservados.</span>
            <span>Conteúdo disponível conforme catálogo vigente.</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
