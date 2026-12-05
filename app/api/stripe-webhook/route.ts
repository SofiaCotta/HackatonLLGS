import type Stripe from 'stripe';
import { stripe } from '@/lib/checkout';
import { supabaseAdmin } from '@/lib/supabase';

export const dynamic = 'force-dynamic';

// POST /api/stripe-webhook → Stripe ci avvisa dei pagamenti.
// - checkout.session.completed → prenotazione 'paid', slot 'booked'
// - checkout.session.expired   → prenotazione 'expired', slot di nuovo 'free'
// Ogni evento viene registrato una sola volta in stripe_events (funzione handle_stripe):
// un reinvio dello stesso evento viene ignorato.
export async function POST(req: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret) {
    console.error('STRIPE_WEBHOOK_SECRET mancante');
    return new Response('Configurazione mancante', { status: 500 });
  }

  // La firma si verifica sul corpo ESATTO ricevuto: quindi req.text(), non req.json().
  const body = await req.text();
  const signature = req.headers.get('stripe-signature');
  if (!signature) return new Response('Firma mancante', { status: 400 });

  let event: Stripe.Event;
  try {
    event = stripe().webhooks.constructEvent(body, signature, secret);
  } catch (e) {
    console.error('Firma Stripe non valida', e);
    return new Response('Firma non valida', { status: 400 });
  }

  if (event.type !== 'checkout.session.completed' && event.type !== 'checkout.session.expired') {
    return Response.json({ received: true, ignored: event.type });
  }

  const session = event.data.object as Stripe.Checkout.Session;
  const bookingId = Number(session.metadata?.booking_id);
  if (!Number.isInteger(bookingId) || bookingId <= 0) {
    // Sessione non creata da noi (es. "stripe trigger"): rispondiamo 200 così Stripe non riprova.
    return Response.json({ received: true, ignored: 'nessun booking_id' });
  }

  if (event.type === 'checkout.session.completed' && session.payment_status !== 'paid') {
    return Response.json({ received: true, ignored: 'pagamento non ancora completato' });
  }

  const { data: updated, error } = await supabaseAdmin().rpc('handle_stripe', {
    p_event: event.id,
    p_type: event.type,
    p_booking: bookingId,
  });

  if (error) {
    // handle_stripe è una transazione: l'evento NON è stato registrato, Stripe riproverà.
    console.error('handle_stripe', error);
    return new Response('Errore del database', { status: 500 });
  }

  // updated = false → evento già visto (duplicato) oppure prenotazione non più 'pending'.
  console.log(`stripe ${event.type} ${event.id} booking=${bookingId} aggiornato=${updated}`);
  return Response.json({ received: true, updated });
}
