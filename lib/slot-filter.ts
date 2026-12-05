import type { Slot } from "./slots";
import { areaOf, areaOrder } from "./areas";

// Filtri e raggruppamento dell'elenco /prenota.
export type SlotFilter = {
  area: string | null;
  subject: string | null;
  tutor: string | null;
  dateFrom: string | null; // YYYY-MM-DD (ora di Roma)
  dateTo: string | null;
};

export type GroupBy = "none" | "subject" | "area";

export const EMPTY_FILTER: SlotFilter = {
  area: null,
  subject: null,
  tutor: null,
  dateFrom: null,
  dateTo: null,
};

const dayKey = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Rome" });

export function applyFilter(slots: Slot[], f: SlotFilter): Slot[] {
  return slots.filter((s) => {
    if (f.area && areaOf(s.subject) !== f.area) return false;
    if (f.subject && s.subject !== f.subject) return false;
    if (f.tutor && s.tutorName !== f.tutor) return false;
    const day = dayKey.format(new Date(s.startsAt));
    if (f.dateFrom && day < f.dateFrom) return false;
    if (f.dateTo && day > f.dateTo) return false;
    return true;
  });
}

export function isEmpty(f: SlotFilter) {
  return Object.values(f).every((v) => !v);
}

// Gruppi nell'ordine giusto; dentro ogni gruppo gli slot restano in ordine di data.
export function groupSlots(slots: Slot[], by: GroupBy): { title: string | null; slots: Slot[] }[] {
  if (by === "none") return [{ title: null, slots }];
  // Per materia: "Fisica" e "fisica" finiscono nello stesso gruppo
  const keyOf = (s: Slot) => {
    if (by === "area") return areaOf(s.subject);
    const t = s.subject.trim();
    return t.charAt(0).toUpperCase() + t.slice(1).toLowerCase();
  };
  const groups = new Map<string, Slot[]>();
  for (const s of slots) {
    const k = keyOf(s);
    groups.set(k, [...(groups.get(k) ?? []), s]);
  }
  return [...groups.entries()]
    .sort(([a], [b]) =>
      by === "area" ? areaOrder(a) - areaOrder(b) || a.localeCompare(b, "it") : a.localeCompare(b, "it"),
    )
    .map(([title, list]) => ({ title, slots: list }));
}
