import Link from "next/link";

const steps = [
  {
    title: "Scegli",
    text: "Consulta gli slot liberi pubblicati dai tutor.",
  },
  {
    title: "Prenota in 2 minuti",
    text: "Paga in sicurezza con Stripe. Lo slot si blocca subito, così nessun altro può prenderlo.",
  },
  {
    title: "Studia",
    text: "Ricevi la conferma e presentati alla lezione.",
  },
];

const reasons = [
  {
    title: "Da studenti per studenti",
    text: "Chi ti aiuta conosce programma, modalità d'esame e docenti del tuo corso.",
  },
  {
    title: "Flessibile e veloce",
    text: "Trovi un orario e prenoti senza attese.",
  },
  {
    title: "Più serietà da entrambe le parti",
    text: "Il pagamento anticipato riduce disdette e ritardi.",
  },
];

export default function Home() {
  return (
    <div className="flex flex-col gap-14">
      <section className="flex flex-col gap-8 pt-6 md:grid md:grid-cols-2 md:items-center md:gap-12">
        <div className="flex flex-col gap-3">
          <h1 className="text-3xl font-bold leading-tight tracking-tight md:text-5xl">
            Peer Up Sapienza
          </h1>
          <p className="text-xl font-semibold text-indigo-700">
            Ripetizioni tra studenti, prenotate in due minuti.
          </p>
          <p className="text-slate-600">
            Hai un esame vicino? Scegli uno studente che l&apos;ha già passato,
            prenota uno slot libero, paga e ricevi subito la conferma. Zero chat
            infinite, zero imbarazzi sui pagamenti.
          </p>
        </div>
        <div className="flex flex-col gap-3">
          <Link href="/prenota" className="btn-primary">
            Prenota uno slot
          </Link>
          <Link href="/tutor" className="btn-secondary">
            Diventa tutor
          </Link>
        </div>
      </section>

      <section aria-labelledby="come-funziona" className="flex flex-col gap-5">
        <h2 id="come-funziona" className="text-2xl font-bold">
          Come funziona
        </h2>
        <ol className="flex flex-col gap-4 md:grid md:grid-cols-3 md:gap-6">
          {steps.map((step, i) => (
            <li key={step.title} className="flex gap-4">
              <span
                aria-hidden
                className="flex size-9 shrink-0 items-center justify-center rounded-full bg-indigo-600 font-semibold text-white"
              >
                {i + 1}
              </span>
              <div className="flex flex-col gap-1 pt-1">
                <h3 className="font-semibold">{step.title}</h3>
                <p className="text-slate-600">{step.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="perche" className="flex flex-col gap-5">
        <h2 id="perche" className="text-2xl font-bold">
          Perché Peer Up
        </h2>
        <ul className="flex flex-col gap-3 md:grid md:grid-cols-3 md:gap-6">
          {reasons.map((reason) => (
            <li
              key={reason.title}
              className="flex flex-col gap-1 rounded-xl border border-slate-200 bg-white p-5"
            >
              <h3 className="font-semibold">{reason.title}</h3>
              <p className="text-slate-600">{reason.text}</p>
            </li>
          ))}
        </ul>
      </section>

      <p className="text-center text-xs text-slate-500">
        Progetto indipendente, non affiliato all&apos;Università Sapienza
      </p>
    </div>
  );
}
