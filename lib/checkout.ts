import Stripe from 'stripe';
import { supabaseAdmin } from '@/lib/supabase';

// Client Stripe usato SOLO dal server. La chiave segreta resta in .env.local / Vercel.
let client: Stripe | null = null;

export function stripe(): Stripe {
  if (client) return client;
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) throw new Error('STRIPE_SECRET_KEY mancante');
  client = new Stripe(key);
  return client;
}

// Indirizzo del sito per success_url / cancel_url.
// Usa APP_URL; ma se su Vercel APP_URL punta a localhost (copiato da .env.local),
// usa il dominio di produzione che Vercel fornisce in automatico.
function baseUrl(): string {
  const appUrl = process.env.APP_URL?.trim().replace(/\/+$/, '');
  const vercelHost =
    process.env.VERCEL_ENV === 'production'
      ? process.env.VERCEL_PROJECT_PRODUCTION_URL
      : process.env.VERCEL_URL;
  if (appUrl && !(vercelHost && /localhost|127\.0\.0\.1/.test(appUrl))) return appUrl;
  if (vercelHost) return `https://${vercelHost}`;
  throw new Error('APP_URL mancante');
}

// /api/book chiama questa funzione dopo aver bloccato lo slot (reserve_slot, 31 minuti).
// Crea la sessione Stripe Checkout e ne restituisce l'url.
// Se lancia un errore, /api/book libera slot e prenotazione (status 'expired' / 'free').
export async function createCheckout(
  bookingId: number,
  slotId: number,
  email: string
): Promise<string> {
  const appUrl = baseUrl();

  const db = supabaseAdmin();

  // L'importo arriva SOLO dal database, mai dal browser.
  const { data: slot, error } = await db
    .from('slots')
    .select('subject, tutor_name, starts_at, price_cents')
    .eq('id', slotId)
    .single();
  if (error || !slot) throw new Error(`Slot ${slotId} non trovato`);

  const priceCents = Number(slot.price_cents);
  if (!Number.isInteger(priceCents) || priceCents < 50) {
    throw new Error(`Prezzo non valido per lo slot ${slotId}`);
  }

  const startsAt = new Date(slot.starts_at).toLocaleString('it-IT', {
    timeZone: 'Europe/Rome',
    dateStyle: 'medium',
    timeStyle: 'short',
  });

  const session = await stripe().checkout.sessions.create({
    mode: 'payment',
    customer_email: email,
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: 'eur',
          unit_amount: priceCents,
          product_data: {
            name: `Lezione di ${slot.subject}`,
            description: `Con ${slot.tutor_name} · ${startsAt}`,
          },
        },
      },
    ],
    metadata: { booking_id: String(bookingId) },
    // 31 minuti: il minimo di Stripe è 30, e lo slot resta 'held' per 31.
    expires_at: Math.floor(Date.now() / 1000) + 31 * 60,
    success_url: `${appUrl}/successo?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${appUrl}/annullato?session_id={CHECKOUT_SESSION_ID}`,
  });

  // Colleghiamo la sessione alla prenotazione.
  const { error: saveError } = await db
    .from('bookings')
    .update({ stripe_session_id: session.id })
    .eq('id', bookingId);

  if (saveError || !session.url) {
    // Prima di liberare lo slot chiudiamo la sessione: nessuno deve poter pagare
    // una prenotazione che stiamo per annullare.
    await stripe().checkout.sessions.expire(session.id).catch(() => {});
    throw new Error(`Sessione Stripe non salvata per la prenotazione ${bookingId}`);
  }

  return session.url;
}
