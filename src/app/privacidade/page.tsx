import type { Metadata } from "next";
import { LegalPage, type LegalSection } from "@/components/legal/LegalPage";

export const metadata: Metadata = {
  title: "Política de Privacidade",
  description: "Como o NyxPlayer coleta, usa, armazena e protege dados pessoais.",
};

const sections: LegalSection[] = [
  {
    title: "1. Quem é o controlador e como falar conosco",
    paragraphs: [
      "O NyxPlayer é o controlador dos dados pessoais tratados na prestação do serviço, nos termos da Lei nº 13.709/2018 (Lei Geral de Proteção de Dados Pessoais - LGPD).",
      "Para dúvidas, solicitações ou exercício de direitos relacionados aos seus dados pessoais, entre em contato pelo WhatsApp informado no final desta página. O responsável pelo tratamento poderá solicitar informações adicionais para confirmar sua identidade e evitar o acesso indevido a dados de terceiros.",
    ],
  },
  {
    title: "2. Dados pessoais coletados",
    paragraphs: ["Conforme o uso do serviço, podemos tratar as seguintes categorias de dados:"],
    items: [
      "Conta e assinatura: nome de usuário, senha armazenada de forma protegida (hash), data de criação, plano, data de validade, quantidade de telas e limite de perfis.",
      "Perfis: nome do perfil, avatar, tipo de perfil (adulto ou Kids), existência de PIN e respectivo hash de proteção.",
      "Uso do serviço: progresso de reprodução, episódios marcados como vistos, títulos acessados e preferências de reprodução. O histórico local de aberturas e as preferências de tema ficam armazenados no navegador ou aparelho.",
      "Dados técnicos e de segurança: endereço IP, identificador de dispositivo, cookies essenciais de sessão e de perfil, registros de acesso, datas e horários de requisições e contadores de limite de uso.",
      "Atendimento e suporte por IA: as mensagens enviadas ao assistente virtual são processadas para gerar a resposta e podem conter dados que você decida informar. Não envie senhas, dados de cartão ou documentos pelo assistente.",
      "Métricas de uso: informações agregadas de desempenho e navegação no site, por meio de ferramenta de analytics da plataforma de hospedagem.",
    ],
  },
  {
    title: "3. Finalidades e bases legais",
    paragraphs: ["Os dados são utilizados para:"],
    items: [
      "Criar e administrar sua conta, autenticar o acesso, controlar planos, telas, dispositivos e perfis, com base na execução do contrato.",
      "Prestar suporte, responder dúvidas, registrar solicitações e enviar comunicações operacionais relacionadas ao serviço, com base na execução do contrato e no legítimo interesse.",
      "Salvar progresso de reprodução, histórico, preferências e aplicar a proteção infantil dos perfis Kids, com base na execução do contrato e no legítimo interesse de segurança.",
      "Prevenir fraude, abuso, compartilhamento indevido de contas, ataques e uso excessivo, com base no legítimo interesse e na proteção do serviço.",
      "Cumprir obrigações legais e regulatórias, com base no cumprimento de obrigação legal ou regulatória.",
      "Melhorar o desempenho e a experiência do site, com base no legítimo interesse e, quando exigido pela legislação, no consentimento.",
    ],
  },
  {
    title: "4. Compartilhamento e transferência de dados",
    paragraphs: [
      "Não vendemos dados pessoais. O compartilhamento ocorre apenas com fornecedores necessários à operação do serviço, sob obrigações contratuais de segurança e confidencialidade, incluindo:",
    ],
    items: [
      "Hospedagem, conteúdo e métricas de uso (Vercel).",
      "Banco de dados na nuvem (MongoDB Atlas).",
      "Provedores de conteúdo, catálogo e reprodução usados para disponibilizar filmes, séries, canais e imagens.",
      "Provedor terceiro de inteligência artificial (NVIDIA) para processar as mensagens do assistente de suporte e gerar respostas.",
      "Autoridades públicas, quando houver obrigação legal, ordem judicial ou requisição lícita.",
    ],
  },
  {
    title: "5. Cookies e armazenamento local",
    paragraphs: [
      "Utilizamos cookies essenciais e armazenamento local do navegador para manter a sessão, identificar o perfil ativo, guardar preferências de tema, modo leve e histórico local de aberturas. Esses recursos são necessários para o funcionamento do serviço.",
      "Você pode limpar cookies e dados locais nas configurações do navegador, mas isso pode encerrar sua sessão e apagar preferências locais. Não utilizamos cookies próprios de publicidade comportamental.",
    ],
  },
  {
    title: "6. Direitos do titular",
    paragraphs: ["Nos termos da LGPD, você pode solicitar, pelos canais de atendimento:"],
    items: [
      "Confirmação da existência de tratamento e acesso aos dados pessoais.",
      "Correção de dados incompletos, inexatos ou desatualizados.",
      "Anonimização, bloqueio ou eliminação de dados desnecessários, excessivos ou tratados em desconformidade.",
      "Portabilidade dos dados, observadas as regras e limitações legais.",
      "Informações sobre compartilhamento e sobre as consequências da recusa de consentimento, quando aplicável.",
      "Revogação do consentimento, exclusão de dados tratados com base no consentimento e oposição a tratamentos baseados em legítimo interesse, quando cabível.",
      "Petição perante a Autoridade Nacional de Proteção de Dados (ANPD).",
    ],
  },
  {
    title: "7. Retenção e segurança",
    paragraphs: [
      "Os dados são mantidos enquanto a conta estiver ativa, durante a vigência do contrato e pelos prazos necessários ao cumprimento de obrigações legais, ao exercício regular de direitos e à prevenção de fraudes. Após esses prazos, os dados são eliminados ou anonimizados.",
      "Adotamos medidas técnicas e organizacionais razoáveis para proteger os dados, como conexão HTTPS, senhas e PINs armazenados em hash, controle de acesso, separação de dados por perfil, limites de uso e restrição de acesso administrativo. Nenhum sistema é totalmente imune a incidentes; caso ocorra incidente relevante, adotaremos as providências e comunicações previstas na legislação.",
    ],
  },
  {
    title: "8. Crianças e adolescentes",
    paragraphs: [
      "O serviço não é direcionado a crianças para contratação. A criação de contas e contratação de planos deve ser feita por maiores de 18 anos ou por seus responsáveis legais.",
      "O perfil Kids é uma ferramenta de apoio ao controle parental, que filtra o catálogo para exibir apenas conteúdo infantil e familiar até 12 anos. Os responsáveis devem supervisionar o uso do serviço e podem solicitar, pelos canais de atendimento, informações ou exclusão de dados de dependentes sob sua responsabilidade.",
    ],
  },
  {
    title: "9. Alterações da política",
    paragraphs: [
      "Esta Política de Privacidade pode ser atualizada para refletir mudanças no serviço, na legislação ou nas ferramentas utilizadas. A versão vigente ficará sempre disponível nesta página, com a data de atualização. Alterações relevantes poderão ser comunicadas pelos canais de atendimento.",
    ],
  },
];

export default function PrivacidadePage() {
  return (
    <LegalPage
      eyebrow="Institucional"
      title="Política de Privacidade"
      description="Como o NyxPlayer trata, protege e compartilha dados pessoais em conformidade com a LGPD."
      updatedAt="20 de dezembro de 2026"
      sections={sections}
      contactMessage="Olá! Tenho uma dúvida sobre a Política de Privacidade do NyxPlayer."
      otherPage={{ href: "/termos", label: "Ver Termos de Uso" }}
    />
  );
}
