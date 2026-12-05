import Anthropic from '@anthropic-ai/sdk';
import { zodOutputFormat } from '@anthropic-ai/sdk/helpers/zod';
import { z } from 'zod';
import { NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';

export const dynamic = 'force-dynamic';

// POST /api/ai-filter { query } → trasforma una frase in italiano
// ("analisi con Giulia giovedì pomeriggio") in filtri per l'elenco degli slot.
// Non prenota nulla e non legge dati personali: solo materie e nomi dei tutor pubblici.

const FilterSchema = z.object({
  subject: z.string().nullable(), // una delle materie disponibili, o null
  tutor: z.string().nullable(), // uno dei tutor disponibili, o null
  dateFrom: z.string().nullable(), // YYYY-MM-DD, ora di Roma
  dateTo: z.string().nullable(), // YYYY-MM-DD, incluso
  timeFrom: z.string().nullable(), // HH:MM
  timeTo: z.string().nullable(), // HH:MM
});
export type AiFilter = z.infer<typeof FilterSchema>;

const SYSTEM = `Trasformi la richiesta di uno studente in filtri per cercare lezioni di ripetizione.
Rispondi solo con i campi richiesti. Regole:
- subject: scegli SOLO tra le materie disponibili, la più vicina a ciò che chiede (anche abbreviazioni o errori di battitura); null se non ne indica una o nessuna corrisponde.
- tutor: scegli SOLO tra i tutor disponibili (basta nome o cognome); null se non lo indica. "Professore" o "prof" indica il tutor.
- dateFrom/dateTo: intervallo di giorni (YYYY-MM-DD, fuso Europe/Rome) calcolato da oggi. "giovedì" = il prossimo giovedì (oggi se è giovedì), "domani", "questa settimana" = da oggi a domenica, "weekend" = sabato e domenica. Un solo giorno: dateFrom = dateTo. null se non indica date.
- timeFrom/timeTo: fascia oraria HH:MM. mattina 08:00-13:00, pomeriggio 13:00-19:00, sera 19:00-23:00, "dopo le 17" = 17:00-23:59. null se non la indica.
- Non inventare valori che la richiesta non suggerisce.`;

export async function POST(req: Request) {
  let query = '';
  try {
    query = String(((await req.json()) as { query?: unknown }).query ?? '').trim();
  } catch {
    /* corpo non valido */
  }
  if (query.length < 2 || query.length > 300) {
    return NextResponse.json({ error: 'Scrivi cosa cerchi (massimo 300 caratteri).' }, { status: 400 });
  }

  try {
    // Materie e tutor degli slot prenotabili: l'AI può scegliere solo tra questi
    const { data, error } = await supabaseAdmin()
      .from('slots')
      .select('subject, tutor_name')
      .gt('starts_at', new Date().toISOString())
      .in('status', ['free', 'held'])
      .limit(1000);
    if (error) throw error;
    const subjects = [...new Set((data ?? []).map((s) => s.subject as string))].sort();
    const tutors = [...new Set((data ?? []).map((s) => s.tutor_name as string))].sort();

    const today = new Intl.DateTimeFormat('it-IT', {
      timeZone: 'Europe/Rome',
      weekday: 'long',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date());
    const isoToday = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Rome' }).format(new Date());

    const client = new Anthropic(); // legge ANTHROPIC_API_KEY dalle variabili del server
    const response = await client.beta.messages.parse({
      model: 'claude-opus-5-5',
      max_tokens: 2000,
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      output_config: { effort: 'low', format: zodOutputFormat(FilterSchema) },
      system: SYSTEM,
      messages: [
        {
          role: 'user',
          content:
            `Oggi è ${today} (${isoToday}).\n` +
            `Materie disponibili: ${JSON.stringify(subjects)}\n` +
            `Tutor disponibili: ${JSON.stringify(tutors)}\n\n` +
            `Richiesta dello studente: ${JSON.stringify(query)}`,
        },
      ],
    });

    if (response.stop_reason === 'refusal' || !response.parsed_output) {
      return NextResponse.json(
        { error: 'Non ho capito la richiesta. Prova con materia, tutor o giorno.' },
        { status: 422 }
      );
    }

    // Accettiamo solo valori validi: materie e tutor esistenti, date e orari ben formati
    const f = response.parsed_output;
    const filter: AiFilter = {
      subject: f.subject && subjects.includes(f.subject) ? f.subject : null,
      tutor: f.tutor && tutors.includes(f.tutor) ? f.tutor : null,
      dateFrom: f.dateFrom && /^\d{4}-\d{2}-\d{2}$/.test(f.dateFrom) ? f.dateFrom : null,
      dateTo: f.dateTo && /^\d{4}-\d{2}-\d{2}$/.test(f.dateTo) ? f.dateTo : null,
      timeFrom: f.timeFrom && /^\d{2}:\d{2}$/.test(f.timeFrom) ? f.timeFrom : null,
      timeTo: f.timeTo && /^\d{2}:\d{2}$/.test(f.timeTo) ? f.timeTo : null,
    };
    return NextResponse.json({ filter });
  } catch (e) {
    if (e instanceof Anthropic.AuthenticationError) {
      console.error('[ai-filter] ANTHROPIC_API_KEY mancante o non valida');
      return NextResponse.json(
        { error: 'La ricerca AI non è attiva su questo sito. Usa i filtri qui sotto.' },
        { status: 503 }
      );
    }
    if (e instanceof Anthropic.RateLimitError) {
      console.error('[ai-filter] limite di richieste');
      return NextResponse.json({ error: 'Troppe richieste, riprova tra poco.' }, { status: 429 });
    }
    console.error('[ai-filter]', e);
    const missingKey = e instanceof Error && /API key|apiKey|authentication/i.test(e.message);
    return NextResponse.json(
      {
        error: missingKey
          ? 'La ricerca AI non è attiva su questo sito. Usa i filtri qui sotto.'
          : 'La ricerca AI non ha risposto. Usa i filtri qui sotto.',
      },
      { status: missingKey ? 503 : 502 }
    );
  }
}
