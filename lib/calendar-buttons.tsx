"use client";

import { downloadIcs, googleCalendarUrl, type CalendarEvent } from "./calendar";

// Pulsanti "Aggiungi a Google Calendar" e "Scarica .ics" per una lezione.
export default function CalendarButtons({
  event,
  uid,
  compact = false,
}: {
  event: CalendarEvent;
  uid: string;
  compact?: boolean;
}) {
  const size = compact ? "px-3 py-2 text-sm" : "";
  return (
    <div className={`flex flex-col gap-2 ${compact ? "sm:flex-row" : "sm:flex-row sm:gap-3"}`}>
      <a
        href={googleCalendarUrl(event)}
        target="_blank"
        rel="noopener noreferrer"
        className={`btn-secondary ${size}`}
      >
        Aggiungi a Google Calendar
      </a>
      <button
        type="button"
        onClick={() => downloadIcs(event, uid)}
        className={`btn-secondary ${size}`}
      >
        Scarica .ics
      </button>
    </div>
  );
}
