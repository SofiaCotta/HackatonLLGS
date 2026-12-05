import { NextResponse } from 'next/server';
import { supabaseAdmin, EMAIL_RE } from '@/lib/supabase';
import { createCheckout } from '@/lib/checkout';

export const dynamic = 'force-dynamic';

// POST /api/book → lo studente prenota uno slot.
// Riceve: slotId, name, email
// Risponde: 200 { url, bookingId } · 409 se lo slot è già occupato
export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Richiesta non valida.' }, { status: 400 });
  }

  const slotId = Number(body.slotId);
  const name = String(body.name ?? '').trim();
  const email = String(body.email ?? '').trim().toLowerCase();

  if (!Number.isInteger(slotId) || slotId <= 0) return bad('Slot non valido.');
  if (name.length < 2) return bad('Inserisci il tuo nome.');
  if (!EMAIL_RE.test(email)) return bad('Inserisci un indirizzo email valido.');

  const db = supabaseAdmin();

  // ANTI DOUBLE-BOOKING: reserve_slot fa un solo UPDATE atomico dentro il database.
  // Con 20 richieste in parallelo, Postgres blocca la riga: solo la prima trova lo slot 'free',
  // le altre trovano 'held' e ricevono null → 409.
  const { data: bookingId, error } = await db.rpc('reserve_slot', {
    p_slot: slotId,
    p_name: name,
    p_email: email,
  });

  if (error) {
    console.error('reserve_slot', error);
    return NextResponse.json({ error: 'Qualcosa non ha funzionato. Riprova.' }, { status: 500 });
  }
  if (bookingId === null) {
    return NextResponse.json(
      { error: 'Qualcuno ha appena prenotato questo orario. Scegline un altro.' },
      { status: 409 }
    );
  }

  // Pagamento Stripe: lo crea D&A 3 dentro lib/checkout.ts
  try {
    const url = await createCheckout(Number(bookingId), slotId, email);
    return NextResponse.json({ url, bookingId });
  } catch (e) {
    // Se Stripe dà errore, liberiamo slot e prenotazione
    const why = checkoutFailure(e);
    console.error(`[pagamento] booking=${bookingId} slot=${slotId} causa=${why.code}: ${why.log}`);
    await db.from('bookings').update({ status: 'expired' }).eq('id', bookingId).eq('status', 'pending');
    await db.from('slots').update({ status: 'free', held_until: null }).eq('id', slotId).eq('status', 'held');
    return NextResponse.json(
      { error: why.message, code: why.code },
      { status: why.code === 'stripe_config' ? 503 : 502 }
    );
  }
}

// Traduce l'errore di createCheckout: causa vera nei log, messaggio chiaro all'utente.
// Non mette mai chiavi né dettagli interni nella risposta.
function checkoutFailure(e: unknown): { code: string; log: string; message: string } {
  const err = e as { type?: string; message?: string; statusCode?: number };
  const msg = err?.message ?? String(e);
  const released = "L'orario non è stato bloccato: puoi riprovare.";

  if (/STRIPE_SECRET_KEY mancante|APP_URL mancante/.test(msg) || err?.type === 'StripeAuthenticationError') {
    return {
      code: 'stripe_config',
      log: `${msg} → controlla STRIPE_SECRET_KEY (sk_test valida) e APP_URL nelle variabili del server`,
      message: `Il pagamento online non è ancora configurato su questo sito. ${released}`,
    };
  }
  if (err?.type?.startsWith('Stripe')) {
    return {
      code: 'stripe_error',
      log: `${err.type} (${err.statusCode ?? '-'}): ${msg}`,
      message: `Stripe non ha risposto correttamente. ${released}`,
    };
  }
  return {
    code: 'checkout_error',
    log: msg,
    message: `Non siamo riusciti a preparare il pagamento. ${released}`,
  };
}

function bad(message: string) {
  return NextResponse.json({ error: message }, { status: 400 });
}
