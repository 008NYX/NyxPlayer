import type { Metadata } from "next";
import { GuiaClient } from "./GuiaClient";

export const metadata: Metadata = { title: "Guia de programação" };

export default function Page() {
  return <GuiaClient />;
}
