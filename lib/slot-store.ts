"use client";

import { useCallback, useEffect, useState } from "react";
import { toSlot, type ApiSlot, type Slot } from "./slots";

// Chiamate alle API del progetto (app/api). Nessun dato salvato nel browser.

const GENERIC_ERROR = "Qualcosa non ha funzionato. Riprova.";

async function readBody(res: Response): Promise<Record<string, unknown>> {
  try {
    return (await res.json()) as Record<string, unknown>;
  } catch {
    return {};
  }
}

function errorOf(body: Record<string, unknown>): string {
  return typeof body.error === "string" ? body.error : GENERIC_ERROR;
}

// GET /api/slots → { slots: ApiSlot[] }
export async function fetchSlots(): Promise<Slot[]> {
  const res = await fetch("/api/slots", { cache: "no-store" });
  const body = await readBody(res);
  if (!res.ok) throw new Error(errorOf(body));
  return ((body.slots as ApiSlot[] | null) ?? []).map(toSlot);
}

export function useSlots() {
  const [slots, setSlots] = useState<Slot[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let cancelled = false;
    fetchSlots().then(
      (list) => {
        if (cancelled) return;
        setSlots(list);
        setError(null);
        setLoading(false);
      },
      (e: unknown) => {
        if (cancelled) return;
        setError(e instanceof Error ? e.message : GENERIC_ERROR);
        setLoading(false);
      },
    );
    return () => {
      cancelled = true;
    };
  }, [version]);

  const reload = useCallback(() => {
    setLoading(true);
    setVersion((v) => v + 1);
  }, []);

  return { slots, loading, error, reload };
}

export type NewSlot = {
  tutorName: string;
  tutorEmail: string;
  subject: string;
  startsAt: string; // ISO 8601
  priceCents: number; // intero
};

type Result<T> = ({ ok: true } & T) | { ok: false; status: number; error: string };

// POST /api/slots → 201 { slot, token }
export async function createSlot(
  input: NewSlot,
): Promise<Result<{ slot: Slot; token: string }>> {
  try {
    const res = await fetch("/api/slots", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });
    const body = await readBody(res);
    if (!res.ok) return { ok: false, status: res.status, error: errorOf(body) };
    return { ok: true, slot: toSlot(body.slot as ApiSlot), token: String(body.token) };
  } catch {
    return { ok: false, status: 0, error: GENERIC_ERROR };
  }
}

// POST /api/book → 200 { url, bookingId } · 409 { error }
export async function bookSlot(input: {
  slotId: number;
  name: string;
  email: string;
}): Promise<Result<{ url: string | null }>> {
  try {
    const res = await fetch("/api/book", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });
    const body = await readBody(res);
    if (!res.ok) return { ok: false, status: res.status, error: errorOf(body) };
    return { ok: true, url: typeof body.url === "string" ? body.url : null };
  } catch {
    return { ok: false, status: 0, error: GENERIC_ERROR };
  }
}

// GET /api/dashboard?token=... (questa API risponde già in camelCase)
export type DashboardSlot = {
  id: number;
  subject: string;
  startsAt: string;
  priceCents: number;
  status: "free" | "held" | "booked";
  student: { name: string; email: string; status: string } | null;
};

export type Dashboard = {
  tutorName: string;
  slots: DashboardSlot[];
  totals: { slots: number; upcoming: number; booked: number; revenueCents: number };
};

export async function fetchDashboard(token: string): Promise<Result<{ data: Dashboard }>> {
  try {
    const res = await fetch(`/api/dashboard?token=${encodeURIComponent(token)}`, {
      cache: "no-store",
    });
    const body = await readBody(res);
    if (!res.ok) return { ok: false, status: res.status, error: errorOf(body) };
    return { ok: true, data: body as unknown as Dashboard };
  } catch {
    return { ok: false, status: 0, error: GENERIC_ERROR };
  }
}
