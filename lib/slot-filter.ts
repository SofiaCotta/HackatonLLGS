import type { Slot } from "./slots";

// Filtri dell'elenco /prenota (impostati a mano o dalla ricerca AI).
export type SlotFilter = {
  subject: string | null;
  tutor: string | null;
  dateFrom: string | null; // YYYY-MM-DD (ora di Roma)
  dateTo: string | null;
  timeFrom: string | null; // HH:MM
  timeTo: string | null;
};

export const EMPTY_FILTER: SlotFilter = {
  subject: null,
  tutor: null,
  dateFrom: null,
  dateTo: null,
  timeFrom: null,
  timeTo: null,
};

const dayKey = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Rome" });
const timeKey = new Intl.DateTimeFormat("it-IT", {
  timeZone: "Europe/Rome",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

export function applyFilter(slots: Slot[], f: SlotFilter): Slot[] {
  return slots.filter((s) => {
    if (f.subject && s.subject !== f.subject) return false;
    if (f.tutor && s.tutorName !== f.tutor) return false;
    const d = new Date(s.startsAt);
    const day = dayKey.format(d);
    if (f.dateFrom && day < f.dateFrom) return false;
    if (f.dateTo && day > f.dateTo) return false;
    const time = timeKey.format(d);
    if (f.timeFrom && time < f.timeFrom) return false;
    if (f.timeTo && time > f.timeTo) return false;
    return true;
  });
}

export function isEmpty(f: SlotFilter) {
  return Object.values(f).every((v) => !v);
}
