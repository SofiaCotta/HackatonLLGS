import { NextResponse } from 'next/server';
import { stripe } from '@/lib/checkout';
import { SESSION_RE, findBySession, applyStripe, type SessionBooking } from '@/lib/booking-session';
import { notifyPaid, telegramLink } from '@/lib/telegram';

export const dynamic = 'force-dynamic';

// GET /api/booking-status?session_id=cs_... → stato della prenotazione dopo Stripe Checkout.
// Se il webhook non è ancora arrivato, verifica direttamente con Stripe.
// Risponde solo materia, tutor, orario e prezzo: mai email o telefono.
export async function GET(req: Request) {
  const sessionId = new URL(req.url).searchParams.get('session_id') ?? '';
  if (!SESSION_RE.test(sessionId)) {
    return NextResponse.json({ error: 'Sessione non valida.' }, { status: 400 });
  }

  try {
    let booking = await findBySession(sessionId);
    if (!booking) return NextResponse.json({ error: 'Prenotazione non trovata.' }, { status: 404 });

    if (booking.status === 'paid') return NextResponse.json(paid(booking));
    if (booking.status === 'expired') return NextResponse.json({ status: 'expired' });

    // Ancora pending: chiediamo a Stripe
    const session = await stripe().checkout.sessions.retrieve(sessionId);
    if (session.payment_status === 'paid') {
      // Id "session:..." → se poi arriva il webhook vero, handle_stripe non cambia nulla
      const changed = await applyStripe(`session:${session.id}`, 'checkout.session.completed', booking.id);
      if (changed) await notifyPaid(booking.id);
      booking = await findBySession(sessionId);
      if (booking?.status === 'paid') return NextResponse.json(paid(booking));
      console.error(`[booking-status] sessione pagata ma prenotazione ${booking?.id} non pending`);
      return NextResponse.json({ status: 'pending' });
    }
    if (session.status === 'expired') return NextResponse.json({ status: 'expired' });
    return NextResponse.json({ status: 'pending' });
  } catch (e) {
    console.error('[booking-status]', e);
    return NextResponse.json({ error: 'Qualcosa non ha funzionato. Riprova.' }, { status: 500 });
  }
}

function paid(b: SessionBooking) {
  return {
    status: 'paid',
    subject: b.subject,
    tutorName: b.tutorName,
    startsAt: b.startsAt,
    priceCents: b.priceCents,
    telegramUrl: b.telegramCode ? telegramLink(b.telegramCode) : null,
  };
}
