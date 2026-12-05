"use client";

import { useId } from "react";
import type { Slot } from "@/lib/slots";
import { areaOf, areaOrder } from "@/lib/areas";
import { EMPTY_FILTER, isEmpty, type GroupBy, type SlotFilter } from "@/lib/slot-filter";

// Filtri (area, materia, tutor, date) e raggruppamento dell'elenco slot.
export default function SlotFilters({
  slots,
  value,
  onChange,
  groupBy,
  onGroupBy,
}: {
  slots: Slot[];
  value: SlotFilter;
  onChange: (f: SlotFilter) => void;
  groupBy: GroupBy;
  onGroupBy: (g: GroupBy) => void;
}) {
  const id = useId();
  const areas = [...new Set(slots.map((s) => areaOf(s.subject)))].sort(
    (a, b) => areaOrder(a) - areaOrder(b),
  );
  // Le materie seguono l'area scelta
  const subjects = [
    ...new Set(
      slots.filter((s) => !value.area || areaOf(s.subject) === value.area).map((s) => s.subject),
    ),
  ].sort((a, b) => a.localeCompare(b, "it"));
  const tutors = [...new Set(slots.map((s) => s.tutorName))].sort((a, b) => a.localeCompare(b, "it"));

  const set = (patch: Partial<SlotFilter>) => onChange({ ...value, ...patch });

  return (
    <div className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-4">
      <div role="radiogroup" aria-label="Raggruppa per" className="flex flex-wrap items-center gap-2 text-sm">
        <span className="font-medium text-slate-700">Raggruppa per:</span>
        {(
          [
            ["none", "Nessuno"],
            ["area", "Area"],
            ["subject", "Materia"],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            role="radio"
            aria-checked={groupBy === key}
            onClick={() => onGroupBy(key)}
            className={`rounded-full px-3 py-1 font-semibold transition ${
              groupBy === key ? "bg-indigo-600 text-white" : "bg-slate-100 text-slate-700 hover:bg-slate-200"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        <div>
          <label htmlFor={`${id}-area`} className="field-label">Area</label>
          <select
            id={`${id}-area`}
            value={value.area ?? ""}
            onChange={(e) => set({ area: e.target.value || null, subject: null })}
            className="field-input"
          >
            <option value="">Tutte</option>
            {areas.map((a) => (
              <option key={a} value={a}>{a}</option>
            ))}
          </select>
        </div>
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

      {!isEmpty(value) && (
        <button
          type="button"
          onClick={() => onChange(EMPTY_FILTER)}
          className="self-end text-sm font-semibold text-slate-600 underline hover:text-slate-900"
        >
          Azzera filtri
        </button>
      )}
    </div>
  );
}
