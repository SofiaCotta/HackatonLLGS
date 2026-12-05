import type { Metadata } from "next";
import BookingForm from "./booking-form";

export const metadata: Metadata = { title: "Prenota una lezione" };

export default function PrenotaPage() {
  return (
    <section className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-bold">Prenota una lezione</h1>
        <p className="text-slate-600">Scegli uno slot e lascia i tuoi dati.</p>
      </div>
      <BookingForm />
    </section>
  );
}
