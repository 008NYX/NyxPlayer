import { Suspense } from "react";
import type { Metadata } from "next";
import { ProvedoresClient } from "./ProvedoresClient";

export const metadata: Metadata = { title: "Provedores" };

export default function ProvedoresPage() {
  return (
    <Suspense fallback={<div className="pt-24 pb-16 container-app text-sm text-text-muted">Carregando provedores...</div>}>
      <ProvedoresClient />
    </Suspense>
  );
}
