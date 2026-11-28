import { APP } from "@/lib/config";

/** Placeholder landing page (owned by the growth area). */
export default function Home() {
  return (
    <main className="flex flex-1 items-center justify-center p-8">
      <h1 className="font-display text-4xl font-black">{APP.name}</h1>
    </main>
  );
}
