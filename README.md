# Peerappsapienza: tutoring peer-to-peer, da studenti per studenti

Il tutor pubblica i suoi slot, lo studente prenota e paga, conferma e promemoria arrivano in automatico.

Progetto realizzato all'Hackathon JESAP del 5 dicembre 2026.

## Cosa fa
- **Tutor:** crea uno slot (materia, data, prezzo) e riceve un link privato alla sua dashboard
- **Studente:** vede gli slot liberi, prenota con nome ed email e paga con Stripe (modalità test)
- **Conferma automatica:** il webhook di Stripe segna la prenotazione come pagata; email e Telegram avvisano studente e tutor
- **Promemoria:** inviati automaticamente prima della lezione
- **Bonus:** bot Telegram, evento su Google Calendar, dashboard del tutor

## Tecnologie
Next.js (TypeScript, Tailwind) · Supabase (Postgres) · Stripe Checkout in test · Nodemailer con Gmail · Telegram Bot API · Google Calendar API · Vercel

## Prevenzione del double-booking
La prenotazione passa dalla funzione Postgres `reserve_slot`, che esegue **un solo UPDATE atomico**:

```sql
update slots set status = 'held', held_until = now() + interval '31 minutes'
 where id = p_slot and starts_at > now()
   and (status = 'free'
        or (status = 'held' and held_until < now() - interval '2 minutes'));
```

Postgres blocca la riga durante l'aggiornamento: con 20 richieste in parallelo solo la prima trova lo slot `free`; le altre ricevono `null` e l'API risponde **409**. Un indice unico parziale (`one_active_booking`) impedisce comunque due prenotazioni attive sullo stesso slot. Lo slot resta riservato 31 minuti (una sessione Stripe dura almeno 30) e torna libero con l'evento `checkout.session.expired`; se il webhook non arriva, dopo la scadenza (più 2 minuti di margine) lo slot torna comunque prenotabile e la vecchia prenotazione pendente viene segnata `expired`. Gli slot sono illimitati: `GET /api/slots` legge a pagine da 1000.

Test: `node test.mjs https://<sito>.vercel.app <id_slot_libero>` → atteso **1 risposta 200 e 19 risposte 409**.

## Gestione degli errori
- **Slot già preso:** risposta 409 con un messaggio chiaro
- **Carta rifiutata:** gestita da Stripe Checkout, che permette di riprovare (carta di test `4000 0000 0000 0002`)
- **Errore di Stripe alla creazione del pagamento:** slot e prenotazione vengono liberati
- **Webhook duplicato:** la tabella `stripe_events` registra ogni evento e la funzione `handle_stripe` ignora quelli già visti
- **Dati non validi:** date passate, prezzi fuori intervallo ed email errate vengono rifiutati con errore 400

## API
| Chiamata | Riceve | Risponde |
|---|---|---|
| `GET /api/slots` | niente | elenco degli slot liberi |
| `POST /api/slots` | tutorName, tutorEmail, subject, startsAt, priceCents, token (facoltativo) | slot creato e token del tutor |
| `POST /api/book` | slotId, name, email | 200 con url e bookingId; 409 se occupato |
| `GET /api/dashboard?token=...` | token segreto | slot e prenotazioni del tutor |
| `POST /api/stripe-webhook` | evento Stripe | 200 |
| `POST /api/telegram` | messaggio del bot | 200 |
| `GET /api/reminders` | intestazione con segreto | numero di promemoria inviati |

## Come si avvia
1. Su Supabase, aprire il **SQL Editor** ed eseguire `supabase.sql` (tabelle, funzioni e due slot di prova)
2. Creare un file `.env.local` con le variabili qui sotto (**non va mai caricato su GitHub**)
3. `npm install`
4. `npm run dev` e aprire http://localhost:3000

In produzione le stesse variabili vanno inserite in **Vercel → Settings → Environment Variables**.

## Variabili di ambiente (solo i nomi, mai i valori)
```
SUPABASE_URL=
SUPABASE_SECRET_KEY=
STRIPE_SECRET_KEY=
STRIPE_WEBHOOK_SECRET=
APP_URL=
CRON_SECRET=
GMAIL_USER=
GMAIL_APP_PASSWORD=
TELEGRAM_BOT_TOKEN=
TELEGRAM_WEBHOOK_SECRET=
GOOGLE_CLIENT_EMAIL=
GOOGLE_PRIVATE_KEY=
GOOGLE_CALENDAR_ID=
```

## Sicurezza
- Row Level Security attiva su tutte le tabelle, senza regole pubbliche: il database si usa solo dal server
- La chiave segreta di Supabase non ha il prefisso `NEXT_PUBLIC` e non compare nel codice
- Il token della dashboard è un UUID casuale; il link Telegram usa un codice casuale, non un numero progressivo

## Team
| Ruolo | Persona | Cosa ha fatto |
|---|---|---|
| D&A 1 | NOME | Database, API di slot, prenotazione e dashboard, anti double-booking, test di carico |
| D&A 2 | NOME | Interfaccia, esperienza utente, landing page |
| D&A 3 | NOME | Pubblicazione, Stripe, webhook, Telegram, Calendar, promemoria |
| BD | NOME | Interviste, concorrenti, marchio, piano di lancio, pitch |
