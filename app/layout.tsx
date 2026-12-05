import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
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
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">
        <header className="border-b border-slate-200 bg-white">
          <div className="mx-auto flex max-w-md items-center px-4 py-3">
            <Link href="/" className="font-semibold text-indigo-700">
              Peer Up Sapienza
            </Link>
          </div>
        </header>
        <main className="mx-auto w-full max-w-md flex-1 px-4 py-8">
          {children}
        </main>
      </body>
    </html>
  );
}
