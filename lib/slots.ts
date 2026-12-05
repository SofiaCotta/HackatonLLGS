// Tipi e formattazione degli slot usati dall'interfaccia.
export type Slot = {
  id: number;
  tutorName: string;
  subject: string;
  startsAt: string; // ISO 8601
  priceCents: number;
};

// Forma in cui le API (GET e POST /api/slots) restituiscono uno slot.
export type ApiSlot = {
  id: number;
  tutor_name: string;
  subject: string;
  starts_at: string;
  price_cents: number;
};

// Unico punto di conversione da API (snake_case) a interfaccia (camelCase).
export function toSlot(s: ApiSlot): Slot {
  return {
    id: s.id,
    tutorName: s.tutor_name,
    subject: s.subject,
    startsAt: s.starts_at,
    priceCents: s.price_cents,
  };
}

const dateFormatter = new Intl.DateTimeFormat("it-IT", {
  weekday: "short",
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Europe/Rome",
});

const priceFormatter = new Intl.NumberFormat("it-IT", {
  style: "currency",
  currency: "EUR",
});

export function formatDate(iso: string) {
  return dateFormatter.format(new Date(iso));
}

export function formatPrice(cents: number) {
  return priceFormatter.format(cents / 100);
}
