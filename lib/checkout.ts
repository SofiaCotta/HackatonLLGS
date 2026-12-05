// PUNTO DI AGGANCIO PER D&A 3 (Stripe).
// /api/book chiama questa funzione dopo aver bloccato lo slot.
// Deve creare la sessione Stripe Checkout e restituirne l'url.
// Se lancia un errore, /api/book libera automaticamente slot e prenotazione.
//
// Finché D&A 3 non la completa, restituisce null: così D&A 1 può già provare
// il blocco anti double-booking (prima richiesta 200, le altre 409).
export async function createCheckout(
  bookingId: number,
  slotId: number,
  email: string
): Promise<string | null> {
  void bookingId;
  void slotId;
  void email;
  return null;
}
