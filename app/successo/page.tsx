import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Pagamento in verifica" };

export default function SuccessoPage() {
  return (
    <section className="flex flex-col gap-6 pt-8 text-center">
      <div className="mx-auto size-12 animate-spin rounded-full border-4 border-indigo-200 border-t-indigo-600" aria-hidden />
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-bold">Stiamo verificando il pagamento</h1>
        <p className="text-slate-600">
          Ti scriveremo via email appena la prenotazione sarà confermata.
        </p>
      </div>
      <Link href="/" className="btn-secondary">
        Torna alla home
      </Link>
    </section>
  );
}
