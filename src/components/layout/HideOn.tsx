'use client';

import { usePathname } from 'next/navigation';

// Esconde o conteúdo (cabeçalho, rodapé) nas rotas informadas.
export function HideOn({ paths, children }: { paths: string[]; children: React.ReactNode }) {
  const path = usePathname();
  if (paths.includes(path)) return null;
  return <>{children}</>;
}
