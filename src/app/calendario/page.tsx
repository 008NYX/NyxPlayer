import type { Metadata } from "next";
import { CalendarioClient } from "./CalendarioClient";

export const metadata: Metadata = { title: "Calendário de lançamentos" };

export default function Page() {
  return <CalendarioClient />;
}
