-- D&A 1 · Schema e funzioni (dalla guida del team). Incolla TUTTO nel SQL Editor di Supabase e premi Run.

create table slots (
  id bigint generated always as identity primary key,
  tutor_name text not null,
  tutor_email text not null,
  tutor_token text not null,
  subject text not null,
  starts_at timestamptz not null,
  price_cents int not null check (price_cents >= 50),
  status text not null default 'free' check (status in ('free','held','booked')),
  held_until timestamptz
);

create table bookings (
  id bigint generated always as identity primary key,
  slot_id bigint not null references slots(id),
  student_name text not null,
  student_email text not null,
  status text not null default 'pending' check (status in ('pending','paid','expired')),
  stripe_session_id text unique,
  telegram_chat_id text,
  telegram_code uuid not null default gen_random_uuid(),
  reminded_at timestamptz
);

create unique index one_active_booking on bookings(slot_id) where status in ('pending','paid');

create table stripe_events (id text primary key);

alter table slots enable row level security;
alter table bookings enable row level security;
alter table stripe_events enable row level security;

-- Prenota uno slot libero OPPURE uno 'held' il cui blocco è scaduto da più di 2 minuti
-- (il webhook checkout.session.expired può non arrivare). I 2 minuti di margine evitano
-- di riassegnare lo slot mentre una sessione Stripe sta per chiudersi.
-- Concorrenza: è un solo UPDATE; Postgres blocca la riga e chi arriva dopo rilegge
-- held_until già spostato in avanti, quindi non trova più la riga → null → 409.
create or replace function reserve_slot(p_slot bigint, p_name text, p_email text)
returns bigint language plpgsql as $$
declare v_id bigint;
begin
  update slots set status = 'held', held_until = now() + interval '31 minutes'
   where id = p_slot and starts_at > now()
     and (status = 'free'
          or (status = 'held' and held_until < now() - interval '2 minutes'));
  if not found then return null; end if;
  -- La prenotazione pendente del blocco scaduto non vale più
  update bookings set status = 'expired' where slot_id = p_slot and status = 'pending';
  insert into bookings (slot_id, student_name, student_email)
  values (p_slot, p_name, p_email) returning id into v_id;
  return v_id;
end $$;

create or replace function handle_stripe(p_event text, p_type text, p_booking bigint)
returns boolean language plpgsql as $$
declare v_slot bigint;
begin
  insert into stripe_events values (p_event) on conflict do nothing;
  if not found then return false; end if;
  if p_type = 'checkout.session.completed' then
    update bookings set status = 'paid'
     where id = p_booking and status = 'pending' returning slot_id into v_slot;
    update slots set status = 'booked', held_until = null where id = v_slot;
  elsif p_type = 'checkout.session.expired' then
    update bookings set status = 'expired'
     where id = p_booking and status = 'pending' returning slot_id into v_slot;
    update slots set status = 'free', held_until = null where id = v_slot;
  else
    return false;
  end if;
  return v_slot is not null;
end $$;

-- Due slot di prova (tra 2 e 3 giorni)
insert into slots (tutor_name, tutor_email, tutor_token, subject, starts_at, price_cents) values
  ('Giulia Bianchi', 'giulia@example.com', gen_random_uuid()::text, 'Analisi 1', now() + interval '2 days', 1500),
  ('Marco Verdi',    'marco@example.com',  gen_random_uuid()::text, 'Fisica 1',  now() + interval '3 days', 2000);
