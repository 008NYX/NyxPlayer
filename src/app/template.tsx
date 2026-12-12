// Anima a entrada de cada página. O cabeçalho e o rodapé ficam de fora.
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="page-enter">{children}</div>;
}
