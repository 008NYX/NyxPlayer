import { DetailPageLoader } from "@/components/media/DetailPageLoader";
import { hasValidSession } from "@/lib/authServer";
import type { Metadata } from "next";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  return { title: `Dorama ${id} | NyxPlayer` };
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const authenticated = await hasValidSession();
  return <DetailPageLoader kind="dorama" id={id} authenticated={authenticated} />;
}
