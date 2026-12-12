import type { Metadata } from "next";
import { EventosClient } from "./EventosClient";

export const metadata: Metadata = { title: "Eventos esportivos" };

export default function Page() {
  return <EventosClient />;
}
