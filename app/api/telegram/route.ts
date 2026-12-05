import { supabaseAdmin, UUID_RE } from '@/lib/supabase';
import { sendTelegram, lessonText } from '@/lib/telegram';

export const dynamic = 'force-dynamic';

// POST /api/telegram → Telegram ci inoltra i messaggi del bot @PeerUpSapienza_bot.
// Lo studente arriva da /successo con "/start <telegram_code>": colleghiamo la chat
// alla prenotazione e rispondiamo con i dettagli della lezione.
export async function POST(req: Request) {
  const secret = process.env.TELEGRAM_WEBHOOK_SECRET?.trim();
  if (!secret || req.headers.get('x-telegram-bot-api-secret-token') !== secret) {
    return new Response('Non autorizzato', { status: 401 });
  }

  let update: { message?: { chat?: { id?: number }; text?: string } };
  try {
    update = await req.json();
  } catch {
    return new Response('ok');
  }

  const chatId = update.message?.chat?.id;
  const text = update.message?.text?.trim() ?? '';
  if (!chatId) return new Response('ok');

  const code = text.match(/^\/start(?:@\w+)?\s+(\S+)/)?.[1] ?? '';
  if (!UUID_RE.test(code)) {
    await sendTelegram(
      chatId,
      'Ciao! Per ricevere conferme e promemoria apri il link "Ricevi la conferma su Telegram" dalla pagina di conferma della tua prenotazione su Peer Up Sapienza.'
    );
    return new Response('ok');
  }

  try {
    const { data, error } = await supabaseAdmin()
      .from('bookings')
      .update({ telegram_chat_id: String(chatId) })
      .eq('telegram_code', code)
      .select('status, slots(subject, tutor_name, starts_at)')
      .maybeSingle();
    if (error) throw error;

    if (!data) {
      await sendTelegram(chatId, 'Non troviamo questa prenotazione. Riapri il link dalla pagina di conferma.');
      return new Response('ok');
    }

    const raw = data.slots as unknown;
    const slot = (Array.isArray(raw) ? raw[0] : raw) as {
      subject: string;
      tutor_name: string;
      starts_at: string;
    } | null;
    const details = slot ? `\n${lessonText(slot)}` : '';
    const msg =
      data.status === 'paid'
        ? `✅ Prenotazione confermata!${details}\n\nTi scriveremo qui anche i promemoria.`
        : data.status === 'expired'
          ? `Questa prenotazione non è più valida.${details}`
          : `Collegato! Ti avviseremo qui appena il pagamento sarà confermato.${details}`;
    await sendTelegram(chatId, msg);
  } catch (e) {
    console.error('[telegram] collegamento', e);
    await sendTelegram(chatId, 'Qualcosa non ha funzionato. Riprova tra poco.');
  }
  // Rispondiamo sempre 200: altrimenti Telegram ripete lo stesso messaggio.
  return new Response('ok');
}
