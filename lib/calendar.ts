// Evento di calendario per una lezione: link Google Calendar e file .ics.
// Nessuna API e nessuna chiave: tutto si genera nel browser.
export type CalendarEvent = {
  title: string;
  startsAt: string; // ISO 8601
  minutes?: number; // default 60
  details: string;
};

// 2026-12-10T10:00:00.000Z → 20261210T100000Z
function utcStamp(d: Date) {
  return d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
}

function range(e: CalendarEvent) {
  const start = new Date(e.startsAt);
  const end = new Date(start.getTime() + (e.minutes ?? 60) * 60_000);
  return { start: utcStamp(start), end: utcStamp(end) };
}

export function googleCalendarUrl(e: CalendarEvent) {
  const { start, end } = range(e);
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: e.title,
    dates: `${start}/${end}`,
    details: e.details,
    ctz: 'Europe/Rome',
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

// Testo per i campi .ics (RFC 5545): niente a capo né separatori non protetti.
function icsText(s: string) {
  return s.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/([,;])/g, '\\$1');
}

export function icsContent(e: CalendarEvent, uid: string) {
  const { start, end } = range(e);
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Peer Up Sapienza//IT',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${uid}@peerup-sapienza`,
    `DTSTAMP:${utcStamp(new Date())}`,
    `DTSTART:${start}`,
    `DTEND:${end}`,
    `SUMMARY:${icsText(e.title)}`,
    `DESCRIPTION:${icsText(e.details)}`,
    'BEGIN:VALARM',
    'TRIGGER:-PT1H',
    'ACTION:DISPLAY',
    `DESCRIPTION:${icsText(e.title)}`,
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ].join('\r\n');
}

export function downloadIcs(e: CalendarEvent, uid: string, filename = 'lezione.ics') {
  const blob = new Blob([icsContent(e, uid)], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
