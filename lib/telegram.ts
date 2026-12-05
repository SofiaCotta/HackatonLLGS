import { supabaseAdmin } from '@/lib/supabase';

// Bot Telegram del progetto. Il token resta solo nelle variabili del server.
export const TELEGRAM_BOT_USERNAME = 'PeerUpSapienza_bot';

export function telegramLink(code: string) {
  return `https://t.me/${TELEGRAM_BOT_USERNAME}?start=${encodeURIComponent(code)}`;
}

export async function sendTelegram(chatId: string | number, text: string): Promise<boolean> {
  const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
  if (!token) {
    console.error('[telegram] TELEGRAM_BOT_TOKEN mancante: messaggio non inviato');
    return false;
  }
  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: chatId, text }),
    });
    if (!res.ok) console.error('[telegram] sendMessage', res.status, await res.text());
    return res.ok;
  } catch (e) {
    console.error('[telegram] sendMessage', e);
    return false;
  }
}

const when = new Intl.DateTimeFormat('it-IT', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  hour: '2-digit',
  minute: '2-digit',
  timeZone: 'Europe/Rome',
});

type SlotInfo = { subject: string; tutor_name: string; starts_at: string };

export function lessonText(slot: SlotInfo) {
  return `📚 ${slot.subject} con ${slot.tutor_name}\n🗓 ${when.format(new Date(slot.starts_at))}`;
}

// Avvisa lo studente su Telegram che la prenotazione è pagata (se ha collegato il bot).
// Non blocca mai il pagamento: gli errori finiscono solo nei log.
export async function notifyPaid(bookingId: number) {
  try {
    const { data } = await supabaseAdmin()
      .from('bookings')
      .select('telegram_chat_id, slots(subject, tutor_name, starts_at)')
      .eq('id', bookingId)
      .maybeSingle();
    if (!data?.telegram_chat_id) return;
    const raw = data.slots as unknown;
    const slot = (Array.isArray(raw) ? raw[0] : raw) as SlotInfo | null;
    if (!slot) return;
    await sendTelegram(data.telegram_chat_id, `✅ Prenotazione confermata!\n${lessonText(slot)}`);
  } catch (e) {
    console.error('[telegram] notifyPaid', e);
  }
}
