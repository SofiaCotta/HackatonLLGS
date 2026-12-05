"use client";

import { useId, useState, type FormEvent } from "react";
import { bookSlot, useSlots } from "@/lib/slot-store";
import { formatDate, formatPrice } from "@/lib/slots";
import { applyFilter, EMPTY_FILTER, groupSlots, type GroupBy, type SlotFilter } from "@/lib/slot-filter";
import SlotFilters from "./slot-filters";

export default function BookingForm() {
  const id = useId();
  const { slots, loading, error: loadError, reload } = useSlots();
  const [filter, setFilter] = useState<SlotFilter>(EMPTY_FILTER);
  const [groupBy, setGroupBy] = useState<GroupBy>("area");
  const visible = applyFilter(slots, filter);
  const groups = groupSlots(visible, groupBy);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (submitting) return;
    const data = new FormData(e.currentTarget);
    setError(null);
    setSubmitting(true);

    const result = await bookSlot({
      slotId: Number(data.get("slotId")),
      name: String(data.get("name") ?? "").trim(),
      email: String(data.get("email") ?? "").trim(),
    });

    if (result.ok && result.url) {
      // Resta "in invio" mentre il browser passa a Stripe
      window.location.assign(result.url);
      return;
    }

    setSubmitting(false);
    if (result.ok) {
      // L'API ha risposto 200 ma senza url (pagamento non ancora collegato)
      setError("Il pagamento non è ancora attivo. Riprova più tardi.");
      reload();
      return;
    }
    setError(result.error);
    if (result.status === 409) reload();
  }

  const errorBox = error && (
    <p role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-800">
      {error}
    </p>
  );

  if (loading && slots.length === 0) {
    return (
      <p role="status" className="rounded-xl bg-white p-4 text-slate-600">
        Caricamento degli slot…
      </p>
    );
  }

  if (loadError && slots.length === 0) {
    return (
      <div className="flex flex-col gap-3">
        <p role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-800">
          {loadError}
        </p>
        <button type="button" onClick={reload} className="btn-secondary">
          Riprova
        </button>
      </div>
    );
  }

  if (slots.length === 0) {
    return (
      <div className="flex flex-col gap-3">
        {errorBox}
        <p className="rounded-xl bg-white p-4 text-slate-600">
          Nessuno slot disponibile al momento.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
    <SlotFilters
      slots={slots}
      value={filter}
      onChange={setFilter}
      groupBy={groupBy}
      onGroupBy={setGroupBy}
    />
    <form onSubmit={handleSubmit} className="flex flex-col gap-6">
      {errorBox}

      <fieldset className="grid gap-3 md:grid-cols-2 lg:grid-cols-3" disabled={submitting}>
        <legend className="field-label mb-2 md:col-span-full">
          Scegli uno slot ({visible.length} di {slots.length})
          {loading && <span className="ml-2 text-slate-500">(aggiornamento…)</span>}
        </legend>
        {visible.length === 0 && (
          <p className="rounded-xl bg-white p-4 text-slate-600 md:col-span-full">
            Nessuno slot con questi filtri. Prova ad allargare le date o azzera i filtri.
          </p>
        )}
        {groups.map((group) => [
          group.title && (
            <h2
              key={`g-${group.title}`}
              className="mt-2 flex items-baseline gap-2 border-b border-slate-200 pb-1 text-lg font-semibold first-of-type:mt-0 md:col-span-full"
            >
              {group.title}
              <span className="text-sm font-normal text-slate-500">({group.slots.length})</span>
            </h2>
          ),
          ...group.slots.map((slot) => (
          <label
            key={slot.id}
            className="flex cursor-pointer items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 transition has-checked:border-indigo-500 has-checked:ring-2 has-checked:ring-indigo-200"
          >
            <input
              type="radio"
              name="slotId"
              value={slot.id}
              required
              className="size-5 accent-indigo-600"
            />
            <span className="flex flex-1 flex-col">
              <span className="font-semibold">{slot.subject}</span>
              <span className="text-sm text-slate-600">
                {slot.tutorName} · {formatDate(slot.startsAt)}
              </span>
            </span>
            <span className="font-semibold text-indigo-700">
              {formatPrice(slot.priceCents)}
            </span>
          </label>
          )),
        ])}
      </fieldset>

      <fieldset className="flex w-full flex-col gap-4 md:mx-auto md:max-w-[480px]" disabled={submitting}>
        <div>
          <label htmlFor={`${id}-name`} className="field-label">
            Nome
          </label>
          <input
            id={`${id}-name`}
            name="name"
            required
            minLength={2}
            autoComplete="name"
            className="field-input"
          />
        </div>
        <div>
          <label htmlFor={`${id}-email`} className="field-label">
            Email
          </label>
          <input
            id={`${id}-email`}
            name="email"
            type="email"
            required
            autoComplete="email"
            inputMode="email"
            className="field-input"
          />
        </div>
      </fieldset>

      <button type="submit" disabled={submitting} className="btn-primary md:mx-auto md:max-w-[480px]">
        {submitting ? "Invio in corso…" : "Prenota e paga"}
      </button>
    </form>
    </div>
  );
}
