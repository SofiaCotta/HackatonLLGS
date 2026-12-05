import type { Metadata } from "next";
import DashboardView from "./dashboard-view";

export const metadata: Metadata = {
  title: "La tua dashboard",
  robots: { index: false, follow: false },
};

export default async function DashboardPage({ searchParams }: PageProps<"/dashboard">) {
  const { token } = await searchParams;
  const value = typeof token === "string" ? token : "";

  return (
    <section className="flex flex-col gap-6">
      <h1 className="text-2xl font-bold">La tua dashboard</h1>
      <DashboardView key={value} token={value} />
    </section>
  );
}
