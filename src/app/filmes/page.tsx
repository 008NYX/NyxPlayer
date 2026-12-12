import { CatalogPage } from "@/components/catalog/CatalogPage";
export const metadata = { title: "Filmes" };
export default function Page() {
  return <CatalogPage kind="filme" title="Filmes" subtitle="Explore o catálogo completo de filmes. Filtre por gênero e encontre algo para assistir agora." />;
}
