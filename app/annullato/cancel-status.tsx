"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

export default function CancelStatus({ sessionId }: { sessionId: string | null }) {
  const [paid, setPaid] = useState(false);

  useEffect(() => {
    if (!sessionId) return;
    fetch("/api/cancel-checkout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ session_id: sessionId }),
    })
      .then((res) => res.json())
      .then((body: { status?: string }) => setPaid(body.status === "paid"))
      .catch(() => {});
  }, [sessionId]);

  if (paid) {
    return (
      <section className="mx-auto flex w-full max-w-[480px] flex-col gap-6 pt-8 text-center">
        <h1 className="text-2xl font-bold">Questo pagamento risulta già completato</h1>
        <Link href={`/successo?session_id=${encodeURIComponent(sessionId!)}`} className="btn-primary">
          Vedi la conferma
        </Link>
      </section>
    );
  }

  return (
    <section className="mx-auto flex w-full max-w-[480px] flex-col gap-6 pt-8 text-center">
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-bold">Pagamento annullato</h1>
        <p className="text-slate-600">
          L&apos;orario è di nuovo disponibile. Non ti è stato addebitato nulla.
        </p>
      </div>
      <Link href="/prenota" className="btn-primary">Scegli un altro orario</Link>
    </section>
  );
}
