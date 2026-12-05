import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { Fraunces, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const fraunces = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
});

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Peer Up Sapienza",
  description: "Ripetizioni tra studenti, prenotate in due minuti.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#4f46e5",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="it"
      className={`${fraunces.variable} ${jakarta.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">
        <header className="border-b border-slate-200 bg-white">
          <nav className="mx-auto flex max-w-md items-center gap-4 px-4 py-3 md:max-w-[1100px]">
            <Link href="/" className="mr-auto font-display text-lg font-semibold text-indigo-700">
              Peer Up Sapienza
            </Link>
            <Link href="/prenota" className="text-sm font-semibold text-slate-700 hover:text-indigo-700">
              Prenota
            </Link>
            <Link href="/tutor" className="text-sm font-semibold text-slate-700 hover:text-indigo-700">
              Diventa tutor
            </Link>
          </nav>
        </header>
        <main className="mx-auto w-full max-w-md flex-1 px-4 py-8 md:max-w-[1100px] md:py-12">
          {children}
        </main>
      </body>
    </html>
  );
}
