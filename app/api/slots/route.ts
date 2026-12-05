import { NextResponse } from 'next/server';
import { supabaseAdmin, EMAIL_RE, UUID_RE } from '@/lib/supabase';

export const dynamic = 'force-dynamic';

// Supabase restituisce al massimo 1000 righe per richiesta: leggiamo a pagine
// finché ce ne sono, così l'elenco non ha limiti.
const PAGE = 1000;

// GET /api/slots → elenco degli slot prenotabili e futuri (senza email né token dei tutor).
// Prenotabile = 'free', oppure 'held' con blocco scaduto da più di 2 minuti
// (stessa regola di reserve_slot in supabase.sql).
export async function GET() {
  try {
    const now = new Date();
    const holdCutoff = new Date(now.getTime() - 2 * 60 * 1000).toISOString();
    const slots: Record<string, unknown>[] = [];

    for (let from = 0; ; from += PAGE) {
      const { data, error } = await supabaseAdmin()
        .from('slots')
        .select('id, tutor_name, subject, starts_at, price_cents')
        .or(`status.eq.free,and(status.eq.held,held_until.lt.${holdCutoff})`)
        .gt('starts_at', now.toISOString())
        .order('starts_at', { ascending: true })
        .order('id', { ascending: true })
        .range(from, from + PAGE - 1);
      if (error) throw error;
      slots.push(...data);
      if (data.length < PAGE) break;
    }

    return NextResponse.json({ slots });
  } catch (e) {
    console.error('GET /api/slots', e);
    return NextResponse.json({ error: 'Qualcosa non ha funzionato. Riprova.' }, { status: 500 });
  }
}

// POST /api/slots → il tutor pubblica uno slot.
// Riceve: tutorName, tutorEmail, subject, startsAt, priceCents, token (facoltativo)
// Risponde: lo slot creato e il token segreto del tutor (serve per la dashboard)
export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Richiesta non valida.' }, { status: 400 });
  }

  const tutorName = String(body.tutorName ?? '').trim();
  const tutorEmail = String(body.tutorEmail ?? '').trim().toLowerCase();
  const subject = String(body.subject ?? '').trim();
  const startsAt = new Date(String(body.startsAt ?? ''));
  const priceCents = Number(body.priceCents);
  const givenToken = typeof body.token === 'string' ? body.token.trim() : '';

  // Validazione: rifiutiamo dati mancanti, date passate e prezzi non validi
  if (tutorName.length < 2) return bad('Inserisci il nome del tutor.');
  if (!EMAIL_RE.test(tutorEmail)) return bad('Inserisci un indirizzo email valido.');
  if (subject.length < 2) return bad('Indica la materia.');
  if (isNaN(startsAt.getTime())) return bad('Data non valida.');
  if (startsAt.getTime() <= Date.now()) return bad('La data deve essere nel futuro.');
  if (!Number.isInteger(priceCents) || priceCents < 50 || priceCents > 50000)
    return bad('Il prezzo deve essere tra 0,50 € e 500 €.');

  try {
    const db = supabaseAdmin();

    // Token: riusiamo quello del tutor se ne ha già uno valido, altrimenti ne generiamo uno nuovo
    let token: string = crypto.randomUUID();
    if (givenToken && UUID_RE.test(givenToken)) {
      const { data: existing } = await db
        .from('slots')
        .select('tutor_token')
        .eq('tutor_token', givenToken)
        .eq('tutor_email', tutorEmail)
        .limit(1);
      if (existing && existing.length > 0) token = givenToken;
    }

    const { data, error } = await db
      .from('slots')
      .insert({
        tutor_name: tutorName,
        tutor_email: tutorEmail,
        tutor_token: token,
        subject,
        starts_at: startsAt.toISOString(),
        price_cents: priceCents,
      })
      .select('id, tutor_name, subject, starts_at, price_cents, status')
      .single();
    if (error) throw error;

    return NextResponse.json({ slot: data, token }, { status: 201 });
  } catch (e) {
    console.error('POST /api/slots', e);
    return NextResponse.json({ error: 'Qualcosa non ha funzionato. Riprova.' }, { status: 500 });
  }
}

function bad(message: string) {
  return NextResponse.json({ error: message }, { status: 400 });
}
