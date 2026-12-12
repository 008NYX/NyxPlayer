import { CatalogPage } from "@/components/catalog/CatalogPage";
export const metadata = { title: "Animes" };
export default function Page() {
  return <CatalogPage kind="anime" title="Animes" subtitle="Do shounen ao slice of life. Descubra animes com filtros por gênero." />;
}
