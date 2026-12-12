import { DetailPageLoader } from "@/components/media/DetailPageLoader";
import { hasValidSession } from "@/lib/authServer";
import type { Metadata } from "next";

export function generateMetadata({ params }: { params: { id: string } }): Metadata {
  return { title: `Filme ${params.id} | NyxPlayer` };
}

export default async function Page({ params }: { params: { id: string } }) {
  const authenticated = await hasValidSession();
  return <DetailPageLoader kind="filme" id={params.id} authenticated={authenticated} />;
}
