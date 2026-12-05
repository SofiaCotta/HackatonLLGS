"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { fetchDashboard, type Dashboard } from "@/lib/slot-store";
import { formatDate, formatPrice } from "@/lib/slots";
import CalendarButtons from "@/lib/calendar-buttons";

const STATUS_LABEL = {
  free: "Libero",
  held: "In attesa di pagamento",
  booked: "Prenotato",
} as const;

type State =
  | { kind: "loading" }
  | { kind: "error"; message: string }
  | { kind: "ready"; data: Dashboard };

export default function DashboardView({ token }: { token: string }) {
  const [state, setState] = useState<State>(
    token ? { kind: "loading" } : { kind: "error", message: "Link della dashboard non valido." },
  );

  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    fetchDashboard(token).then((result) => {
      if (cancelled) return;
      setState(
        result.ok ? { kind: "ready", data: result.data } : { kind: "error", message: result.error },
      );
    });
    return () => {
      cancelled = true;
    };
  }, [token]);

  if (state.kind === "loading") {
    return (
      <p role="status" className="rounded-xl bg-white p-4 text-slate-600">
        Caricamento della dashboard…
      </p>
    );
  }

  if (state.kind === "error") {
    return (
      <div className="flex flex-col gap-3">
        <p role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-800">
          {state.message}
        </p>
        <Link href="/tutor" className="btn-secondary">
          Pubblica uno slot
        </Link>
      </div>
    );
  }

  const { tutorName, slots, totals } = state.data;

  return (
    <div className="flex flex-col gap-6">
      <p className="text-slate-600">Ciao {tutorName}!</p>

      <dl className="grid grid-cols-2 gap-3">
        {[
          ["Slot totali", String(totals.slots)],
          ["In arrivo", String(totals.upcoming)],
          ["Prenotati", String(totals.booked)],
          ["Incasso", formatPrice(totals.revenueCents)],
        ].map(([label, value]) => (
          <div key={label} className="rounded-xl border border-slate-200 bg-white p-4">
            <dt className="text-sm text-slate-600">{label}</dt>
            <dd className="text-xl font-semibold">{value}</dd>
          </div>
        ))}
      </dl>

      <ul className="flex flex-col gap-3">
        {slots.map((slot) => (
          <li
            key={slot.id}
            className="flex flex-col gap-1 rounded-xl border border-slate-200 bg-white p-4"
          >
            <div className="flex items-center justify-between gap-3">
              <span className="font-semibold">{slot.subject}</span>
              <span className="font-semibold text-indigo-700">
                {formatPrice(slot.priceCents)}
              </span>
            </div>
            <span className="text-sm text-slate-600">{formatDate(slot.startsAt)}</span>
            <span className="text-sm">
              {STATUS_LABEL[slot.status] ?? slot.status}
              {slot.student && ` · ${slot.student.name} (${slot.student.email})`}
            </span>
            {slot.status === "booked" && (
              <div className="pt-2">
                <CalendarButtons
                  compact
                  uid={`slot-${slot.id}`}
                  event={{
                    title: `Lezione di ${slot.subject}${slot.student ? ` con ${slot.student.name}` : ""}`,
                    startsAt: slot.startsAt,
                    details: `Lezione di ${slot.subject} (60 minuti). Prezzo: ${formatPrice(slot.priceCents)}. Prenotata su Peer Up Sapienza.`,
                  }}
                />
              </div>
            )}
          </li>
        ))}
      </ul>

      <Link href="/tutor" className="btn-secondary">
        Pubblica un altro slot
      </Link>
    </div>
  );
}
