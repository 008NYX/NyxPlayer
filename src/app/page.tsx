import Link from 'next/link';
import {
  Film,
  Clapperboard,
  Sparkles,
  Tv,
  Radio,
  CalendarDays,
  Zap,
  ShieldCheck,
  MessageCircle,
  Check,
  ArrowRight,
  MonitorPlay,
  Wifi,
  Star,
  Download,
  Smartphone,
} from 'lucide-react';
import { site, plans, contact, whatsappLink } from '@/config/site';

const services = [
  { icon: Film, title: 'Filmes', text: 'Lançamentos e clássicos, com busca rápida e filtros por gênero.' },
  { icon: Clapperboard, title: 'Séries', text: 'Temporadas completas com todos os episódios e troca automática de fonte.' },
  { icon: Sparkles, title: 'Animes e doramas', text: 'Catálogo separado, legendado e dublado, sempre atualizado.' },
  { icon: Tv, title: 'Canais ao vivo', text: 'Esportes, notícias, filmes e canais abertos, direto na tela.' },
  { icon: Radio, title: 'Eventos esportivos', text: 'Jogos e lutas do dia, com link pronto para assistir.' },
  { icon: CalendarDays, title: 'Guia de TV', text: 'Programação do dia canal por canal, com calendário de lançamentos.' },
];

const steps = [
  { n: '1', title: 'Chame no WhatsApp', text: 'Diga o plano que quer e quantas telas precisa.' },
  { n: '2', title: 'Receba seu acesso', text: 'Enviamos usuário e senha na hora, com a data de validade.' },
  { n: '3', title: 'Entre e assista', text: 'Funciona no celular, na TV, no computador e em TV box.' },
];

const perks = [
  { icon: MonitorPlay, label: 'Full HD e 4K' },
  { icon: Zap, label: 'Modo leve para TV box' },
  { icon: Wifi, label: 'Funciona em 4G e Wi-Fi' },
  { icon: ShieldCheck, label: 'Acesso com senha' },
];

export default function Landing() {
  const heroMessage = 'Olá! Quero contratar o NyxPlayer. Pode me passar os valores?';

  return (
    <div className="min-h-screen bg-[#080a0f]">
      {/* Barra superior */}
      <header className="sticky top-0 z-50 border-b border-white/10 bg-[#080a0f]/80 backdrop-blur-xl">
        <div className="container-app h-16 flex items-center justify-between gap-3">
          <Link href="/" className="flex items-center gap-2" aria-label="NyxPlayer">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/favicon.svg" alt="NyxPlayer" width={32} height={32} className="w-8 h-8 rounded-lg" />
            <span className="font-display text-lg font-extrabold tracking-[-0.03em] text-white">
              Nyx<span className="text-gradient">Player</span>
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-sm text-text-muted" aria-label="Seções">
            <a href="#servicos" className="hover:text-white transition">Serviços</a>
            <a href="#planos" className="hover:text-white transition">Planos</a>
            <a href="#como-funciona" className="hover:text-white transition">Como funciona</a>
          </nav>

          <div className="flex items-center gap-2">
            <Link href="/login" className="btn-ghost text-sm">Entrar</Link>
            <a
              href={whatsappLink(heroMessage)}
              target="_blank"
              rel="noreferrer noopener"
              className="btn-primary text-sm"
            >
              <MessageCircle size={16} />
              Contratar
            </a>
          </div>
        </div>
      </header>

      {/* Destaque */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 overflow-hidden">
          {/* Imagem de fundo: sala de cinema escura */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/bg/cinema.jpg" alt="" aria-hidden className="h-full w-full object-cover object-center opacity-70" />
          <div className="absolute inset-0 bg-[#080a0f]/35" />
          <div className="absolute inset-0 bg-gradient-to-b from-[#080a0f]/20 via-[#080a0f]/55 to-[#080a0f]" />
        </div>
        <div className="relative container-app pt-16 pb-20 md:pt-24 md:pb-28 text-center">
          <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-brand-light border border-brand/30 bg-brand/10 rounded-full px-3 py-1.5">
            <Star size={13} /> Streaming completo, sem complicação
          </span>

          <h1 className="mt-6 font-display text-[2.6rem] font-extrabold leading-[1.02] tracking-[-0.04em] md:text-6xl">
            Filmes, séries e TV ao vivo
            <br />
            <span className="text-gradient">em um só lugar</span>
          </h1>

          <p className="mt-5 max-w-2xl mx-auto text-base md:text-lg text-text-muted">
            {site.description} Um único acesso para toda a família, com suporte no WhatsApp e
            funcionamento em qualquer aparelho.
          </p>

          <div className="mt-9 flex flex-col sm:flex-row items-center justify-center gap-3">
            <a
              href={whatsappLink(heroMessage)}
              target="_blank"
              rel="noreferrer noopener"
              className="btn-primary w-full sm:w-auto justify-center px-6 py-3 text-base"
            >
              <MessageCircle size={18} />
              Contratar pelo WhatsApp
            </a>
            <Link href="/login" className="btn-ghost w-full sm:w-auto justify-center px-6 py-3 text-base">
              Já tenho conta <ArrowRight size={16} />
            </Link>
          </div>

          <ul className="mt-10 flex flex-wrap items-center justify-center gap-x-6 gap-y-3 text-sm text-text-muted">
            {perks.map((p) => (
              <li key={p.label} className="inline-flex items-center gap-2">
                <p.icon size={16} className="text-brand-light" />
                {p.label}
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Serviços */}
      <section id="servicos" className="container-app py-16 md:py-20 scroll-mt-20">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-widest text-brand-light">O que vem incluso</p>
          <h2 className="mt-2 font-display text-3xl font-extrabold tracking-[-0.035em] md:text-4xl">
            Tudo o que você assiste, em um só login
          </h2>
          <p className="mt-3 text-text-muted">
            Catálogo grande, canais ao vivo e eventos no mesmo lugar. Sem instalar nada.
          </p>
        </div>

        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 stagger">
          {services.map((s) => (
            <div key={s.title} className="surface p-6">
              <span className="w-11 h-11 rounded-xl bg-brand/15 border border-brand/25 grid place-items-center">
                <s.icon size={20} className="text-brand-light" />
              </span>
              <h3 className="mt-4 font-bold text-lg">{s.title}</h3>
              <p className="mt-1.5 text-sm text-text-muted leading-relaxed">{s.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Planos */}
      <section id="planos" className="py-16 md:py-20 bg-surface/30 border-y border-line/60 scroll-mt-20">
        <div className="container-app">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-widest text-brand-light">Planos</p>
            <h2 className="mt-2 font-display text-3xl font-extrabold tracking-[-0.035em] md:text-4xl">
              Escolha por quanto tempo quer assistir
            </h2>
            <p className="mt-3 text-text-muted">
              Quanto maior o período, menor o valor mensal. O plano de 2 meses é o mais vendido.
            </p>
          </div>

          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4 stagger">
            {plans.map((plan) => (
              <div
                key={plan.id}
                className={`surface p-6 flex flex-col relative ${plan.highlight ? 'border-brand/50' : ''}`}
              >
                {plan.badge && (
                  <span
                    className={`absolute -top-3 left-6 text-[11px] font-bold uppercase tracking-wide px-2.5 py-1 rounded-full ${
                      plan.highlight ? 'bg-brand text-white' : 'bg-white/10 text-white border border-white/20'
                    }`}
                  >
                    {plan.badge}
                  </span>
                )}

                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-sm font-bold uppercase tracking-wide text-white">{plan.name}</h3>
                  {plan.discount && (
                    <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-brand/15 text-brand-light border border-brand/30 whitespace-nowrap">
                      {plan.discount}
                    </span>
                  )}
                </div>

                <p className="mt-4 font-display text-[2rem] font-extrabold tracking-[-0.04em]">{plan.price}</p>
                <p className="text-sm text-text-muted mt-1">{plan.monthly}</p>
                {plan.save && <p className="text-xs text-emerald-300 mt-1.5">{plan.save}</p>}

                <ul className="mt-5 space-y-2 text-sm text-text-muted flex-1">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-start gap-2">
                      <Check size={15} className="text-brand-light mt-0.5 shrink-0" />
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
                  <MessageCircle size={16} />
                  Contratar
                </a>
              </div>
            ))}
          </div>

          <p className="mt-6 text-xs text-text-dim">
            Pagamento e liberação combinados no WhatsApp. O acesso é liberado com usuário e senha.
            Preços por período; o valor mensal é só uma comparação.
          </p>
        </div>
      </section>

      {/* Como funciona */}
      <section id="como-funciona" className="container-app py-16 md:py-20 scroll-mt-20">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-widest text-brand-light">Como funciona</p>
          <h2 className="mt-2 font-display text-3xl font-extrabold tracking-[-0.035em] md:text-4xl">Três passos e pronto</h2>
        </div>

        <div className="mt-10 grid gap-4 md:grid-cols-3 stagger">
          {steps.map((s) => (
            <div key={s.n} className="surface p-6">
              <span className="w-9 h-9 rounded-full bg-brand grid place-items-center text-sm font-bold text-white">
                {s.n}
              </span>
              <h3 className="mt-4 font-bold">{s.title}</h3>
              <p className="mt-1.5 text-sm text-text-muted leading-relaxed">{s.text}</p>
            </div>
          ))}
        </div>

        <div className="mt-8 surface p-6 md:p-8 flex flex-col md:flex-row md:items-center justify-between gap-5 border-brand/30">
          <div>
            <h3 className="font-display text-2xl font-extrabold tracking-[-0.03em]">Pronto para começar?</h3>
            <p className="text-sm text-text-muted mt-1">
              Fale com a gente no WhatsApp. Respondemos rápido e liberamos o acesso no mesmo dia.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-2 shrink-0">
            <a
              href={whatsappLink(heroMessage)}
              target="_blank"
              rel="noreferrer noopener"
              className="btn-primary justify-center"
            >
              <MessageCircle size={16} />
              Chamar no WhatsApp
            </a>
            <Link href="/login" className="btn-ghost justify-center">Entrar</Link>
          </div>
        </div>
      </section>

      {/* Apps */}
      <section id="apps" className="container-app py-16 scroll-mt-20">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-widest text-brand-light">Aplicativos</p>
          <h2 className="mt-2 font-display text-3xl font-extrabold tracking-[-0.035em] md:text-4xl">Instale no celular ou na TV</h2>
          <p className="mt-3 text-sm text-text-muted leading-relaxed">
            Os dois aplicativos abrem a mesma conta e o mesmo catálogo. Escolha o aparelho.
          </p>
        </div>

        <div className="mt-8 grid gap-4 md:grid-cols-2">
          <div className="surface p-6 flex flex-col justify-between gap-5">
            <div>
              <div className="w-11 h-11 rounded-xl bg-brand/15 border border-brand/25 grid place-items-center text-brand-light">
                <Smartphone size={20} />
              </div>
              <h3 className="mt-4 font-display text-xl font-bold text-white">Android (celular e tablet)</h3>
              <p className="mt-1.5 text-sm text-text-muted leading-relaxed">
                Tela cheia, som e rotação livre. Instale o arquivo APK e abra pelo ícone do NyxPlayer.
              </p>
            </div>
            <a href="/downloads/NyxPlayer.apk" download className="btn-primary justify-center">
              <Download size={16} /> Baixar APK do celular
            </a>
          </div>

          <div className="surface p-6 flex flex-col justify-between gap-5">
            <div>
              <div className="w-11 h-11 rounded-xl bg-emerald-400/15 border border-emerald-300/25 grid place-items-center text-emerald-300">
                <Tv size={20} />
              </div>
              <h3 className="mt-4 font-display text-xl font-bold text-white">TV Box e Android TV</h3>
              <p className="mt-1.5 text-sm text-text-muted leading-relaxed">
                Abre direto na lista de apps da TV. Navegue com as setas do controle e confirme com OK.
              </p>
            </div>
            <a href="/downloads/NyxPlayer-TV.apk" download className="btn-ghost justify-center">
              <Download size={16} /> Baixar APK da TV
            </a>
          </div>
        </div>

        <p className="mt-4 text-xs text-text-dim">
          No celular, pode aparecer o aviso de instalar de fonte desconhecida. É normal em APK fora da loja: autorize a instalação.
        </p>
      </section>

      {/* Rodapé */}
      <footer className="border-t border-line bg-[#080a0f]">
        <div className="container-app py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-text-muted">
          <div className="flex items-center gap-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/favicon.svg" alt="NyxPlayer" width={28} height={28} className="w-7 h-7 rounded-lg" />
            <span className="font-semibold text-white">Nyx<span className="text-brand-light">Player</span></span>
          </div>
          <p className="text-xs text-text-dim text-center">
            Contato: {contact.whatsappDisplay}
          </p>
          <Link href="/login" className="hover:text-white transition">Área do assinante</Link>
        </div>
      </footer>
    </div>
  );
}
