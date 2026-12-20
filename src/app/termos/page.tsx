import type { Metadata } from "next";
import { LegalPage, type LegalSection } from "@/components/legal/LegalPage";

export const metadata: Metadata = {
  title: "Termos de Uso",
  description: "Termos e condições de uso do NyxPlayer.",
};

const sections: LegalSection[] = [
  {
    title: "1. Aceitação dos termos",
    paragraphs: [
      "Estes Termos de Uso regulam o acesso e a utilização do NyxPlayer, disponibilizado por meio do site, aplicativos e demais canais oficiais. Ao acessar, criar uma conta, contratar um plano ou utilizar o serviço, você declara que leu, entendeu e concorda com estas condições.",
      "Caso não concorde com qualquer disposição, não utilize o serviço. Se você representa uma empresa ou contrata em nome de outra pessoa, declara ter poderes para aceitar estes termos em seu nome.",
    ],
  },
  {
    title: "2. Descrição do serviço",
    paragraphs: [
      "O NyxPlayer oferece uma interface de acesso e reprodução de filmes, séries, animes, doramas e canais ao vivo, conforme o catálogo vigente e a disponibilidade dos provedores e parceiros de conteúdo.",
      "O catálogo, os títulos, as temporadas, os episódios, os canais e as funcionalidades podem ser alterados, adicionados ou removidos ao longo do tempo por questões técnicas, contratuais ou de disponibilidade dos provedores.",
    ],
  },
  {
    title: "3. Conta e responsabilidade de acesso",
    paragraphs: [
      "O acesso depende de uma conta criada ou liberada pelo atendimento do NyxPlayer. Você se compromete a fornecer informações verdadeiras, manter suas credenciais em sigilo e não compartilhar, vender, alugar ou transferir o acesso para terceiros.",
      "A conta é pessoal e o número de telas simultâneas e de perfis segue o plano contratado. O uso indevido das credenciais ou o compartilhamento fora das condições do plano pode resultar em suspensão do acesso, sem prejuízo das medidas legais cabíveis.",
    ],
  },
  {
    title: "4. Planos, testes e pagamento",
    paragraphs: [
      "Os planos, preços, durações e limites de telas são os exibidos no site no momento da contratação, podendo sofrer alterações para novos contratos. A liberação do acesso ocorre após a confirmação do pagamento ou da ativação pelo atendimento.",
      "Testes grátis, quando oferecidos, têm prazo e condições definidos no atendimento. Ao final do período, o acesso ao player é bloqueado caso não haja contratação de um plano.",
      "Cancelamentos, reembolsos e exercício do direito de arrependimento seguem a legislação brasileira aplicável, em especial o Código de Defesa do Consumidor. Solicitações devem ser feitas pelos canais oficiais de atendimento.",
    ],
  },
  {
    title: "5. Uso permitido e condutas proibidas",
    paragraphs: ["O serviço é destinado ao uso pessoal, doméstico e não comercial. É proibido:"],
    items: [
      "Revender, sublicenciar, compartilhar ou explorar comercialmente o acesso sem autorização expressa do NyxPlayer.",
      "Burlar limites de telas, perfis, senhas, travas infantis, proteções técnicas ou mecanismos de controle de acesso.",
      "Utilizar robôs, scrapers, automações, engenharia reversa ou qualquer tentativa de obter dados, códigos ou conteúdo fora da interface disponibilizada.",
      "Praticar fraudes, ataques, sobrecarga, interferência no funcionamento do serviço ou uso que viole a legislação vigente.",
      "Utilizar o serviço para finalidade ilícita, ofensiva ou que viole direitos de terceiros.",
    ],
  },
  {
    title: "6. Perfis infantis (Kids)",
    paragraphs: [
      "O perfil Kids exibe apenas títulos classificados como infantis ou familiares, com idade recomendada de até 12 anos, conforme as informações disponíveis na base de classificação utilizada pelo serviço, podendo ser bloqueado conteúdo incompatível.",
      "A classificação etária é informativa e pode variar conforme a fonte. Os responsáveis legais devem supervisionar o uso do serviço por crianças e adolescentes e configurar o perfil adequado.",
    ],
  },
  {
    title: "7. Conteúdo e propriedade intelectual",
    paragraphs: [
      "As marcas, logotipos, textos, interfaces e demais elementos do NyxPlayer pertencem ao seu titular ou são utilizados com autorização. Os títulos, imagens, canais e demais conteúdos exibidos pertencem aos seus respectivos titulares e são disponibilizados por meio de provedores e parceiros.",
      "Nada nestes termos transfere ao usuário qualquer direito de propriedade intelectual sobre o conteúdo, os softwares ou as marcas envolvidas. O usuário não pode copiar, gravar, redistribuir ou explorar o conteúdo recebido além do uso pessoal permitido.",
    ],
  },
  {
    title: "8. Disponibilidade, suporte e inteligência artificial",
    paragraphs: [
      "O NyxPlayer busca manter o serviço disponível de forma contínua, mas podem ocorrer interrupções temporárias por manutenção, falhas de terceiros, instabilidade de rede, atualizações ou casos fortuitos e de força maior. Não há garantia de disponibilidade ininterrupta de cada título ou canal.",
      "O suporte pode ser prestado pelo WhatsApp e por assistente virtual com inteligência artificial. A IA fornece apenas orientações gerais sobre o uso do aplicativo, não executa ações, não altera contas e não substitui atendimento humano em assuntos contratuais, financeiros ou de privacidade.",
    ],
  },
  {
    title: "9. Suspensão, encerramento e alterações",
    paragraphs: [
      "O NyxPlayer pode suspender ou encerrar o acesso em caso de violação destes termos, fraude, inadimplência, risco à segurança ou determinação legal, buscando sempre que possível informar o usuário pelos canais cadastrados.",
      "Estes termos podem ser atualizados para refletir mudanças no serviço, na legislação ou nas condições comerciais. A versão vigente será sempre publicada nesta página, com a data de atualização. O uso continuado após a publicação implica concordância com a nova versão.",
    ],
  },
  {
    title: "10. Legislação e foro",
    paragraphs: [
      "Estes termos são regidos pelas leis da República Federativa do Brasil. Eventuais controvérsias serão resolvidas no foro competente conforme as normas de proteção ao consumidor, garantidos os direitos previstos no Código de Defesa do Consumidor e na Lei Geral de Proteção de Dados.",
    ],
  },
];

export default function TermosPage() {
  return (
    <LegalPage
      eyebrow="Institucional"
      title="Termos de Uso"
      description="Condições para utilização do NyxPlayer, contratação de planos, perfis e conteúdo."
      updatedAt="20 de dezembro de 2026"
      sections={sections}
      contactMessage="Olá! Tenho uma dúvida sobre os Termos de Uso do NyxPlayer."
      otherPage={{ href: "/privacidade", label: "Ver Política de Privacidade" }}
    />
  );
}
