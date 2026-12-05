import type { Metadata } from "next";
import CancelStatus from "./cancel-status";

export const metadata: Metadata = { title: "Pagamento annullato" };

export default async function AnnullatoPage(props: PageProps<"/annullato">) {
  const { session_id } = await props.searchParams;
  return <CancelStatus sessionId={typeof session_id === "string" ? session_id : null} />;
}
