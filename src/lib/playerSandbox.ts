// Sandbox dos players em iframe: bloqueia pop-ups, novas abas e redirecionamento da página.
// Sem allow-popups e allow-top-navigation, o player não consegue abrir nada fora do quadro.
// Para desligar em emergência: NEXT_PUBLIC_PLAYER_SANDBOX=off.
export const PLAYER_SANDBOX_OFF = process.env.NEXT_PUBLIC_PLAYER_SANDBOX === 'off';

export const PLAYER_SANDBOX =
  'allow-scripts allow-same-origin allow-forms allow-presentation allow-orientation-lock';
