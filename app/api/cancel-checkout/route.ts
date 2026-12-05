import { NextResponse } from 'next/server';
import { stripe } from '@/lib/checkout';
import { SESSION_RE, findBySession, applyStripe } from '@/lib/booking-session';

export const dynamic = 'force-dynamic';

// POST /api/cancel-checkout { session_id } → lo studente ha annullato su Stripe.
// Chiude la sessione (se ancora aperta) e libera subito lo slot.
export async function POST(req: Request) {
  let sessionId = '';
  try {
    sessionId = String(((await req.json()) as { session_id?: unknown }).session_id ?? '');
  } catch {
    /* corpo non valido */
  }
  if (!SESSION_RE.test(sessionId)) {
    return NextResponse.json({ error: 'Sessione non valida.' }, { status: 400 });
  }

  try {
    const booking = await findBySession(sessionId);
    if (!booking) return NextResponse.json({ error: 'Prenotazione non trovata.' }, { status: 404 });
    if (booking.status === 'paid') return NextResponse.json({ status: 'paid' });

    let session = await stripe().checkout.sessions.retrieve(sessionId);
    if (session.status === 'open') session = await stripe().checkout.sessions.expire(sessionId);

    if (session.payment_status === 'paid' || session.status === 'complete') {
      return NextResponse.json({ status: 'paid' });
    }

    // Id "cancel:..." → idempotente; il webhook expired successivo non cambia nulla
    await applyStripe(`cancel:${session.id}`, 'checkout.session.expired', booking.id);
    return NextResponse.json({ status: 'expired' });
  } catch (e) {
    console.error('[cancel-checkout]', e);
    return NextResponse.json({ error: 'Qualcosa non ha funzionato. Riprova.' }, { status: 500 });
  }
}
