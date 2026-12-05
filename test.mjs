// Test anti double-booking: 20 richieste in parallelo sullo stesso slot.
// Uso: node test.mjs https://VOSTRO-SITO.vercel.app 5     (5 = id di uno slot NUOVO e libero)
const base = process.argv[2] ?? 'https://VOSTRO-SITO.vercel.app';
const slotId = Number(process.argv[3] ?? 1);

const url = `${base.replace(/\/$/, '')}/api/book`;
const body = JSON.stringify({ slotId, name: 'Test', email: 'test@example.com' });

const res = await Promise.all(
  Array.from({ length: 20 }, () =>
    fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body })
      .then((r) => r.status)
      .catch(() => 'errore')
  )
);

const ok = res.filter((x) => x === 200).length;
const busy = res.filter((x) => x === 409).length;
console.log('Risposte:', res.join(' '));
console.log('ok', ok, 'occupato', busy);
console.log(ok === 1 && busy === 19 ? '✅ PASSATO: una sola prenotazione' : '❌ NON PASSATO');
