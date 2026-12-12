import { DetailPageLoader } from "@/components/media/DetailPageLoader";
import { hasValidSession } from "@/lib/authServer";
import type { Metadata } from "next";

export function generateMetadata({ params }: { params: { id: string } }): Metadata {
  return { title: `Anime ${params.id} | NyxPlayer` };
}

export default async function Page({ params }: { params: { id: string } }) {
  const authenticated = await hasValidSession();
  return <DetailPageLoader kind="anime" id={params.id} authenticated={authenticated} />;
}
