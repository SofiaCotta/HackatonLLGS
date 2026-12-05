import type { Metadata } from "next";
import TutorForm from "./tutor-form";

export const metadata: Metadata = { title: "Diventa tutor" };

export default function TutorPage() {
  return (
    <section className="mx-auto flex w-full max-w-[480px] flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-bold">Diventa tutor</h1>
        <p className="text-slate-600">
          Proponi una lezione: comparirà subito tra quelle prenotabili.
        </p>
      </div>
      <TutorForm />
    </section>
  );
}
