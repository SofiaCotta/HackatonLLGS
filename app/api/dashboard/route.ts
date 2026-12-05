import { NextResponse } from 'next/server';
import { supabaseAdmin, UUID_RE } from '@/lib/supabase';

export const dynamic = 'force-dynamic';

type Booking = { id: number; student_name: string; student_email: string; status: string };
type SlotRow = {
  id: number;
  tutor_name: string;
  subject: string;
  starts_at: string;
  price_cents: number;
  status: string;
  bookings: Booking[] | null;
};

// GET /api/dashboard?token=... → slot e prenotazioni di UN solo tutor (quello del token)
export async function GET(req: Request) {
  const token = new URL(req.url).searchParams.get('token') ?? '';
  if (!UUID_RE.test(token)) {
    return NextResponse.json({ error: 'Link della dashboard non valido.' }, { status: 401 });
  }

  try {
    const { data, error } = await supabaseAdmin()
      .from('slots')
      .select('id, tutor_name, subject, starts_at, price_cents, status, bookings(id, student_name, student_email, status)')
      .eq('tutor_token', token) // ogni tutor vede solo i suoi dati
      .order('starts_at', { ascending: true });
    if (error) throw error;

    const rows = (data ?? []) as SlotRow[];
    if (rows.length === 0) {
      return NextResponse.json({ error: 'Link della dashboard non valido.' }, { status: 401 });
    }

    const slots = rows.map((s) => {
      const active = (s.bookings ?? []).find((b) => b.status === 'paid' || b.status === 'pending');
      return {
        id: s.id,
        subject: s.subject,
        startsAt: s.starts_at,
        priceCents: s.price_cents,
        status: s.status, // free | held | booked
        student: active ? { name: active.student_name, email: active.student_email, status: active.status } : null,
      };
    });

    const booked = slots.filter((s) => s.status === 'booked');
    return NextResponse.json({
      tutorName: rows[0].tutor_name,
      slots,
      totals: {
        slots: slots.length,
        upcoming: slots.filter((s) => new Date(s.startsAt) > new Date()).length,
        booked: booked.length,
        revenueCents: booked.reduce((sum, s) => sum + s.priceCents, 0),
      },
    });
  } catch (e) {
    console.error('GET /api/dashboard', e);
    return NextResponse.json({ error: 'Qualcosa non ha funzionato. Riprova.' }, { status: 500 });
  }
}
