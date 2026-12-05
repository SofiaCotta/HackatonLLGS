"use client";

import Link from "next/link";
import { useId, useState, type FormEvent } from "react";
import { createSlot } from "@/lib/slot-store";

export default function TutorForm() {
  const id = useId();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dashboardUrl, setDashboardUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (submitting) return;
    const form = e.currentTarget;
    const data = new FormData(form);
    const price = Number(String(data.get("price")).replace(",", "."));
    const startsAt = new Date(String(data.get("startsAt")));

    if (isNaN(startsAt.getTime())) {
      setError("Data non valida.");
      return;
    }

    setError(null);
    setSubmitting(true);
    const result = await createSlot({
      tutorName: String(data.get("name") ?? "").trim(),
      tutorEmail: String(data.get("email") ?? "").trim(),
      subject: String(data.get("subject") ?? "").trim(),
      startsAt: startsAt.toISOString(),
      priceCents: Math.round(price * 100),
    });
    setSubmitting(false);

    if (!result.ok) {
      setError(result.error);
      return;
    }

    form.reset();
    setCopied(false);
    setDashboardUrl(
      `${window.location.origin}/dashboard?token=${encodeURIComponent(result.token)}`,
    );
  }

  async function copyLink() {
    if (!dashboardUrl) return;
    try {
      await navigator.clipboard.writeText(dashboardUrl);
      setCopied(true);
    } catch {
      setError("Copia non riuscita: seleziona il link e copialo a mano.");
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <fieldset className="flex flex-col gap-4" disabled={submitting}>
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
        <div>
          <label htmlFor={`${id}-subject`} className="field-label">
            Materia
          </label>
          <input
            id={`${id}-subject`}
            name="subject"
            required
            minLength={2}
            placeholder="Es. Matematica"
            className="field-input"
          />
        </div>
        <div>
          <label htmlFor={`${id}-startsAt`} className="field-label">
            Data e ora
          </label>
          <input
            id={`${id}-startsAt`}
            name="startsAt"
            type="datetime-local"
            required
            className="field-input"
          />
        </div>
        <div>
          <label htmlFor={`${id}-price`} className="field-label">
            Prezzo (€)
          </label>
          <input
            id={`${id}-price`}
            name="price"
            type="number"
            required
            min="1"
            max="500"
            step="0.5"
            inputMode="decimal"
            placeholder="15"
            className="field-input"
          />
        </div>
      </fieldset>

      <button type="submit" disabled={submitting} className="btn-primary mt-2">
        {submitting ? "Pubblicazione in corso…" : "Pubblica lo slot"}
      </button>

      {error && (
        <p role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-800">
          {error}
        </p>
      )}

      {dashboardUrl && (
        <div
          role="status"
          className="flex flex-col gap-3 rounded-xl bg-emerald-50 p-4 text-sm text-emerald-800"
        >
          <p>
            Slot pubblicato!{" "}
            <Link href="/prenota" className="font-semibold underline">
              Vedilo in Prenota
            </Link>
          </p>
          <p>
            Questo è il link privato alla tua dashboard. Salvalo: non te lo
            mostreremo di nuovo.
          </p>
          <label htmlFor={`${id}-dashboard`} className="sr-only">
            Link alla dashboard
          </label>
          <input
            id={`${id}-dashboard`}
            readOnly
            value={dashboardUrl}
            onFocus={(e) => e.currentTarget.select()}
            className="field-input text-sm"
          />
          <div className="flex gap-3">
            <button type="button" onClick={copyLink} className="btn-secondary">
              {copied ? "Copiato!" : "Copia"}
            </button>
            <a href={dashboardUrl} className="btn-secondary">
              Apri
            </a>
          </div>
        </div>
      )}
    </form>
  );
}
