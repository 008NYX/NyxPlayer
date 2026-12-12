// Modo leve: desliga animações, desfoques, sombras e baixa a qualidade das imagens.
// A escolha fica no localStorage e vale para todas as páginas.

export const LITE_KEY = 'nyx-lite';

export function isLite(): boolean {
  if (typeof document === 'undefined') return false;
  return document.documentElement.classList.contains('lite');
}

export function setLite(on: boolean): void {
  if (typeof document === 'undefined') return;
  document.documentElement.classList.toggle('lite', on);
  try { localStorage.setItem(LITE_KEY, on ? '1' : '0'); } catch { /* ignorado */ }
}

// Recarrega para aplicar o modo em toda a página de uma vez.
export function toggleLite(): void {
  setLite(!isLite());
  window.location.reload();
}

// Tamanho de imagem menor no modo leve.
export function imgSize(normal: 'w500' | 'w780' | 'original', lite: 'w342' | 'w780' = 'w342'): 'w342' | 'w500' | 'w780' | 'original' {
  return isLite() ? lite : normal;
}
