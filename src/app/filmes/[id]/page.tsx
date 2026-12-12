import { DetailPageLoader } from "@/components/media/DetailPageLoader";
import type { Metadata } from "next";

export function generateMetadata({ params }: { params: { id: string } }): Metadata {
  return { title: `Filme ${params.id} | NyxPlayer` };
}

export default function Page({ params }: { params: { id: string } }) {
  return <DetailPageLoader kind="filme" id={params.id} />;
}
