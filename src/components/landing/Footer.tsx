import Link from "next/link";
import { APP } from "@/lib/config";
import { ROUTES } from "@/lib/contracts";

export function Footer() {
  return (
    <footer className="border-t border-line px-5 py-8 text-sm text-muted">
      <div className="mx-auto flex max-w-md flex-col gap-3">
        <a href={APP.snaptradeLinkUrl} className="font-bold text-paper underline underline-offset-4">
          Powered by SnapTrade
        </a>
        <p>
          Made by{" "}
          <a href={APP.authorUrl} className="text-paper underline underline-offset-4">
            {APP.authorName}
          </a>
          .
        </p>
        <Link href={ROUTES.privacy} className="underline underline-offset-4">
          Privacy
        </Link>
      </div>
    </footer>
  );
}
