"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { formatPrice } from "@/lib/slots";

type Booking = {
  subject: string;
  tutorName: string;
  startsAt: string;
  priceCents: number;
  telegramUrl: string | null;
};
type State =
  | { kind: "pending" }
  | { kind: "late" }
  | { kind: "expired" }
  | { kind: "error"; message: string }
  | ({ kind: "paid" } & Booking);

const POLL_MS = 2000;
const MAX_MS = 30000;

const dateTime = new Intl.DateTimeFormat("it-IT", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Europe/Rome",
});

export default function SuccessStatus({ sessionId }: { sessionId: string | null }) {
  const [state, setState] = useState<State>({ kind: "pending" });

  useEffect(() => {
    if (!sessionId) return;
    let stopped = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const started = Date.now();

    async function check() {
      try {
        const res = await fetch(`/api/booking-status?session_id=${encodeURIComponent(sessionId!)}`, {
          cache: "no-store",
        });
        const body = (await res.json().catch(() => ({}))) as Record<string, unknown>;
        if (stopped) return;
        if (res.status === 400 || res.status === 404) {
          setState({ kind: "error", message: String(body.error ?? "Prenotazione non trovata.") });
          return;
        }
        if (body.status === "paid") {
          setState({
            kind: "paid",
            subject: String(body.subject),
            tutorName: String(body.tutorName),
            startsAt: String(body.startsAt),
            priceCents: Number(body.priceCents),
            telegramUrl: typeof body.telegramUrl === "string" ? body.telegramUrl : null,
          });
          return;
        }
        if (body.status === "expired") {
          setState({ kind: "expired" });
          return;
        }
      } catch {
        /* rete instabile: riproviamo */
      }
      if (stopped) return;
      if (Date.now() - started >= MAX_MS) {
        setState({ kind: "late" });
        return;
      }
      timer = setTimeout(check, POLL_MS);
    }

    check();
    return () => {
      stopped = true;
      if (timer) clearTimeout(timer);
    };
  }, [sessionId]);

  if (!sessionId) {
    return (
      <Box title="Nessun pagamento da verificare">
        <p className="text-slate-600">
          Questa pagina si apre dopo il pagamento con Stripe. Se hai appena pagato, controlla la tua email.
        </p>
        <Link href="/" className="btn-primary">Torna alla home</Link>
      </Box>
    );
  }

  switch (state.kind) {
    case "pending":
      return (
        <Box title="Stiamo verificando il pagamento…" spinner>
          <p className="text-slate-600">Ci vogliono pochi secondi, non chiudere la pagina.</p>
        </Box>
      );
    case "paid":
      return (
        <Box title="Prenotazione confermata!">
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 rounded-xl border border-slate-200 bg-white p-5 text-left">
            <dt className="text-slate-500">Materia</dt>
            <dd className="font-semibold">{state.subject}</dd>
            <dt className="text-slate-500">Tutor</dt>
            <dd className="font-semibold">{state.tutorName}</dd>
            <dt className="text-slate-500">Quando</dt>
            <dd className="font-semibold first-letter:uppercase">{dateTime.format(new Date(state.startsAt))}</dd>
            <dt className="text-slate-500">Prezzo</dt>
            <dd className="font-semibold">{formatPrice(state.priceCents)}</dd>
          </dl>
          {state.telegramUrl && (
            <a
              href={state.telegramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-secondary border-sky-300 text-sky-700 hover:bg-sky-50"
            >
              Ricevi la conferma su Telegram
            </a>
          )}
          <div className="flex flex-col gap-3 sm:flex-row">
            <Link href="/" className="btn-secondary">Torna alla home</Link>
            <Link href="/prenota" className="btn-primary">Prenota un&apos;altra lezione</Link>
          </div>
        </Box>
      );
    case "expired":
      return (
        <Box title="Il tempo per pagare è scaduto">
          <p className="text-slate-600">Lo slot è di nuovo libero.</p>
          <Link href="/prenota" className="btn-primary">Torna a Prenota</Link>
        </Box>
      );
    case "late":
      return (
        <Box title="Conferma in ritardo">
          <p className="text-slate-600">
            Il pagamento è stato ricevuto ma la conferma è in ritardo. Riceverai una email.
          </p>
          <Link href="/" className="btn-secondary">Torna alla home</Link>
        </Box>
      );
    case "error":
      return (
        <Box title="Non troviamo questa prenotazione">
          <p className="text-slate-600">{state.message}</p>
          <Link href="/" className="btn-primary">Torna alla home</Link>
        </Box>
      );
  }
}

function Box({ title, spinner, children }: { title: string; spinner?: boolean; children: React.ReactNode }) {
  return (
    <section className="mx-auto flex w-full max-w-[480px] flex-col gap-6 pt-8 text-center" aria-live="polite">
      {spinner && (
        <div className="mx-auto size-12 animate-spin rounded-full border-4 border-indigo-200 border-t-indigo-600" aria-hidden />
      )}
      <h1 className="text-2xl font-bold">{title}</h1>
      {children}
    </section>
  );
}
