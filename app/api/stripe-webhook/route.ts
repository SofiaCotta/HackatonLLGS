import type Stripe from 'stripe';
import { stripe } from '@/lib/checkout';
import { supabaseAdmin } from '@/lib/supabase';
import { notifyPaid } from '@/lib/telegram';

export const dynamic = 'force-dynamic';

// POST /api/stripe-webhook → Stripe ci avvisa dei pagamenti.
// - checkout.session.completed → prenotazione 'paid', slot 'booked'
// - checkout.session.expired   → prenotazione 'expired', slot di nuovo 'free'
// Ogni evento viene registrato una sola volta in stripe_events (funzione handle_stripe):
// un reinvio dello stesso evento viene ignorato.
export async function POST(req: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET?.trim();

  // La firma si verifica sul corpo ESATTO ricevuto: quindi req.text(), non req.json().
  const body = await req.text();
  const signature = req.headers.get('stripe-signature');
  if (!signature) return new Response('Firma mancante', { status: 400 });

  let event: Stripe.Event;
  try {
    if (!secret) throw new Error('STRIPE_WEBHOOK_SECRET mancante');
    event = stripe().webhooks.constructEvent(body, signature, secret);
  } catch (e) {
    // Firma non valida (es. STRIPE_WEBHOOK_SECRET sbagliato): non ci fidiamo del corpo,
    // ma rileggiamo l'evento direttamente dall'API Stripe con la chiave segreta.
    // Un evento inventato non esiste su Stripe → 400.
    const verified = await retrieveFromStripe(body);
    if (!verified) {
      console.error('Firma Stripe non valida', e);
      return new Response('Firma non valida', { status: 400 });
    }
    console.warn('Firma non valida: evento verificato via API Stripe. Controlla STRIPE_WEBHOOK_SECRET.');
    event = verified;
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

  if (updated === true && event.type === 'checkout.session.completed') await notifyPaid(bookingId);

  // updated = false → evento già visto (duplicato) oppure prenotazione non più 'pending'.
  console.log(`stripe ${event.type} ${event.id} booking=${bookingId} aggiornato=${updated}`);
  return Response.json({ received: true, updated });
}

async function retrieveFromStripe(body: string): Promise<Stripe.Event | null> {
  let id: unknown;
  try {
    id = (JSON.parse(body) as { id?: unknown }).id;
  } catch {
    return null;
  }
  if (typeof id !== 'string' || !/^evt_[A-Za-z0-9]+$/.test(id)) return null;
  try {
    return await stripe().events.retrieve(id);
  } catch {
    return null;
  }
}
