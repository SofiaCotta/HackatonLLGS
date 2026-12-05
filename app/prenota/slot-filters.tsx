"use client";

import { useId, useState, type FormEvent } from "react";
import type { Slot } from "@/lib/slots";
import { EMPTY_FILTER, isEmpty, type SlotFilter } from "@/lib/slot-filter";

// Ricerca AI ("analisi con Giulia giovedì pomeriggio") + filtri manuali.
// La ricerca AI imposta solo i filtri: la scelta dello slot resta allo studente.
export default function SlotFilters({
  slots,
  value,
  onChange,
}: {
  slots: Slot[];
  value: SlotFilter;
  onChange: (f: SlotFilter) => void;
}) {
  const id = useId();
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  const subjects = [...new Set(slots.map((s) => s.subject))].sort();
  const tutors = [...new Set(slots.map((s) => s.tutorName))].sort();

  async function askAi(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy || query.trim().length < 2) return;
    setBusy(true);
    setAiError(null);
    try {
      const res = await fetch("/api/ai-filter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query }),
      });
      const body = (await res.json().catch(() => ({}))) as { filter?: SlotFilter; error?: string };
      if (!res.ok || !body.filter) {
        setAiError(body.error ?? "La ricerca AI non ha risposto. Usa i filtri qui sotto.");
      } else {
        onChange({ ...EMPTY_FILTER, ...body.filter });
        if (isEmpty(body.filter)) setAiError("Non ho trovato filtri in questa frase: prova con materia, tutor o giorno.");
      }
    } catch {
      setAiError("La ricerca AI non ha risposto. Usa i filtri qui sotto.");
    }
    setBusy(false);
  }

  const set = (patch: Partial<SlotFilter>) => onChange({ ...value, ...patch });
  const timeLabel =
    value.timeFrom || value.timeTo ? `${value.timeFrom ?? "00:00"}–${value.timeTo ?? "23:59"}` : null;

  return (
    <div className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-4">
      <form onSubmit={askAi} className="flex flex-col gap-2 sm:flex-row" role="search">
        <label htmlFor={`${id}-ai`} className="sr-only">
          Cerca con AI
        </label>
        <input
          id={`${id}-ai`}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          maxLength={300}
          placeholder="✨ Es. analisi con Giulia giovedì pomeriggio"
          className="field-input flex-1"
        />
        <button type="submit" disabled={busy || query.trim().length < 2} className="btn-primary sm:w-auto">
          {busy ? "Cerco…" : "Cerca con AI"}
        </button>
      </form>
      {aiError && (
        <p role="status" className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
          {aiError}
        </p>
      )}

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <div>
          <label htmlFor={`${id}-subject`} className="field-label">Materia</label>
          <select
            id={`${id}-subject`}
            value={value.subject ?? ""}
            onChange={(e) => set({ subject: e.target.value || null })}
            className="field-input"
          >
            <option value="">Tutte</option>
            {subjects.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor={`${id}-tutor`} className="field-label">Tutor</label>
          <select
            id={`${id}-tutor`}
            value={value.tutor ?? ""}
            onChange={(e) => set({ tutor: e.target.value || null })}
            className="field-input"
          >
            <option value="">Tutti</option>
            {tutors.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor={`${id}-from`} className="field-label">Dal</label>
          <input
            id={`${id}-from`}
            type="date"
            value={value.dateFrom ?? ""}
            onChange={(e) => set({ dateFrom: e.target.value || null })}
            className="field-input"
          />
        </div>
        <div>
          <label htmlFor={`${id}-to`} className="field-label">Al</label>
          <input
            id={`${id}-to`}
            type="date"
            value={value.dateTo ?? ""}
            onChange={(e) => set({ dateTo: e.target.value || null })}
            className="field-input"
          />
        </div>
      </div>

      {(timeLabel || !isEmpty(value)) && (
        <div className="flex flex-wrap items-center gap-2 text-sm">
          {timeLabel && (
            <button
              type="button"
              onClick={() => set({ timeFrom: null, timeTo: null })}
              className="rounded-full bg-indigo-50 px-3 py-1 font-medium text-indigo-700 hover:bg-indigo-100"
            >
              Orario {timeLabel} ✕
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              onChange(EMPTY_FILTER);
              setQuery("");
              setAiError(null);
            }}
            className="ml-auto font-semibold text-slate-600 underline hover:text-slate-900"
          >
            Azzera filtri
          </button>
        </div>
      )}
    </div>
  );
}
