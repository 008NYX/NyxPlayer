import type { Metadata } from "next";
import { Suspense } from "react";
import { EventosClient } from "./EventosClient";

export const metadata: Metadata = { title: "Eventos esportivos" };

export default function Page() {
  return <Suspense fallback={<div className="pt-28 container-app text-text-muted">Carregando eventos...</div>}><EventosClient /></Suspense>;
}
