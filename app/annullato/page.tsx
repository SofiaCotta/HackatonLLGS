import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Pagamento annullato" };

export default function AnnullatoPage() {
  return (
    <section className="flex flex-col gap-6 pt-8 text-center">
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-bold">Pagamento annullato</h1>
        <p className="text-slate-600">
          Non ti è stato addebitato nulla. Puoi scegliere un altro slot quando vuoi.
        </p>
      </div>
      <Link href="/prenota" className="btn-primary">
        Torna a Prenota
      </Link>
    </section>
  );
}
