import { supabaseAdmin } from '@/lib/supabase';

// Prenotazione collegata a una sessione Stripe Checkout (solo server).
// Non legge mai email o telefono.
export const SESSION_RE = /^cs_(test|live)_[A-Za-z0-9]+$/;

export type SessionBooking = {
  id: number;
  status: 'pending' | 'paid' | 'expired';
  subject: string;
  tutorName: string;
  startsAt: string;
  priceCents: number;
  telegramCode: string;
};

export async function findBySession(sessionId: string): Promise<SessionBooking | null> {
  const { data, error } = await supabaseAdmin()
    .from('bookings')
    .select('id, status, telegram_code, slots(subject, tutor_name, starts_at, price_cents)')
    .eq('stripe_session_id', sessionId)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const raw = data.slots as unknown;
  const slot = (Array.isArray(raw) ? raw[0] : raw) as {
    subject: string;
    tutor_name: string;
    starts_at: string;
    price_cents: number;
  } | null;
  return {
    id: Number(data.id),
    status: data.status as SessionBooking['status'],
    subject: slot?.subject ?? '',
    tutorName: slot?.tutor_name ?? '',
    startsAt: slot?.starts_at ?? '',
    priceCents: Number(slot?.price_cents ?? 0),
    telegramCode: String(data.telegram_code ?? ''),
  };
}

// Stessa funzione usata dal webhook: registra l'id una sola volta (idempotente).
export async function applyStripe(eventId: string, type: string, bookingId: number): Promise<boolean> {
  const { data, error } = await supabaseAdmin().rpc('handle_stripe', {
    p_event: eventId,
    p_type: type,
    p_booking: bookingId,
  });
  if (error) throw error;
  return data === true;
}
