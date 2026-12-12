import { CatalogPage } from "@/components/catalog/CatalogPage";
export const metadata = { title: "Séries" };
export default function Page() {
  return <CatalogPage kind="serie" title="Séries" subtitle="Séries para maratonar. Escolha um gênero e mergulhe na próxima história." />;
}
