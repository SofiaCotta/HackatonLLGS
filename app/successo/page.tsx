import type { Metadata } from "next";
import SuccessStatus from "./success-status";

export const metadata: Metadata = { title: "Conferma prenotazione" };

export default async function SuccessoPage(props: PageProps<"/successo">) {
  const { session_id } = await props.searchParams;
  const sessionId = typeof session_id === "string" ? session_id : null;
  return <SuccessStatus sessionId={sessionId} />;
}
