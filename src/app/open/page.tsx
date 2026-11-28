import type { Metadata } from "next";
import Link from "next/link";
import { OpenInBrowser } from "@/components/connect/OpenInBrowser";
import { APP } from "@/lib/config";

export const metadata: Metadata = {
  title: "Open in your browser",
  robots: { index: false },
};

export default function OpenPage() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col px-5 pb-10 pt-6">
      <Link href="/" className="font-display text-sm font-black tracking-tight text-paper/70">
        {APP.name}
      </Link>
      <div className="mt-10">
        <OpenInBrowser />
      </div>
    </main>
  );
}
