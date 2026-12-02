import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { DeleteNotice } from "@/components/landing/DeleteNotice";
import { Logo } from "@/components/brand/Logo";
import { APP } from "@/lib/config";
import { ROUTES } from "@/lib/contracts";

export const metadata: Metadata = {
  title: "Privacy",
  description: `What ${APP.name} stores, for how long, and how to delete it.`,
};

export default function PrivacyPage() {
  return (
    <main className="mx-auto w-full max-w-md flex-1 px-5 pb-16 pt-6">
      <Link href={ROUTES.home} aria-label={`${APP.name}, home`}>
        <Logo className="text-[1.45rem]" />
      </Link>
      <h1 className="mt-10 font-display text-5xl font-black leading-none tracking-tight">Privacy</h1>
      <p className="mt-4 text-sm text-muted">
        Short version: read-only, your recap is kept for a week and deletable any time, and one anonymous row of scores is
        kept for ranking.
      </p>
      <Suspense fallback={null}>
        <DeleteNotice />
      </Suspense>

      <Section title="Who runs this">
        <p>
          {APP.name} is run by{" "}
          <a href={APP.authorUrl} className="underline underline-offset-4">
            {APP.authorName}
          </a>
          .{" "}
          {APP.contactEmail ? (
            <>
              Questions or requests:{" "}
              <a href={`mailto:${APP.contactEmail}`} className="underline underline-offset-4">
                {APP.contactEmail}
              </a>
              .
            </>
          ) : (
            <>Contact details are on that site.</>
          )}
        </p>
      </Section>

      <Section title="What we can see">
        <p>
          When you connect, you give read-only access through SnapTrade. We can read your accounts&apos; holdings and
          2026 transactions. We cannot place trades or move money.
        </p>
        <p>
          You sign in with your brokerage through SnapTrade. We never see or store your brokerage password.
        </p>
      </Section>

      <Section title="What we keep, and for how long">
        <ul className="flex flex-col gap-3">
          <li>
            <strong>An encrypted session cookie</strong> in your browser, which holds the read-only access. It lasts 7
            days.
          </li>
          <li>
            <strong>Your recap summary</strong> on our server: counts, tickers and totals, never individual
            transactions, account numbers or your brokerage&apos;s name. It is deleted after 7 days.
          </li>
          <li>
            <strong>A share card</strong>, only if you make a share link. It holds what the card shows, the style
            you picked and, only if you type one, the name you want on it. No dollar amounts. It is public to anyone
            with the link, including a friend you challenge, and is kept until you delete it.
          </li>
          <li>
            <strong>One anonymous row for ranking</strong>: the six scores on your Trader Card and your recap&apos;s
            number in order of arrival. It holds no name, no account, no tickers and no dollar amounts, so it cannot
            be traced back to you. It is how the app can say &ldquo;top 10% for Nerve, among 212 recaps&rdquo;. It is
            kept until the 2026 season ends, which is longer than the week your recap is kept. Delete my data removes
            your row while your session lasts (7 days); after that nothing ties the row to you, so we cannot find it
            to remove it.
          </li>
          <li>
            <strong>Three small cookies</strong>: your quiz answers (7 days), the link you arrived from (until you
            close your browser) and, if a friend challenged you, which card you were asked to beat (7 days, removed
            once you see the result).
          </li>
          <li>
            <strong>Your music choice</strong>, kept in your browser only, so the recap remembers whether you picked a
            track or turned it off.
          </li>
        </ul>
      </Section>

      <Section title="Who else is involved">
        <ul className="flex flex-col gap-3">
          <li>
            <strong>SnapTrade</strong> connects to your brokerage and provides the read-only data. The &ldquo;Powered by
            SnapTrade&rdquo; badge on the home page is an image loaded from SnapTrade&apos;s site.
          </li>
          <li>
            <strong>Anthropic</strong> writes the one-line roast at the end. It is sent counts, percentages, month
            names, tickers and your archetype, never dollar amounts or account details.
          </li>
          <li>
            <strong>PostHog</strong> counts visits and steps (like finishing the quiz or connecting) without cookies
            and without recording your screen.
          </li>
        </ul>
        <p>We don&apos;t sell data and there are no ads.</p>
      </Section>

      <Section title="Deleting your data">
        <p>
          On your recap page, tap <strong>Delete my data</strong>. That deletes your recap summary and share card,
          revokes our access through SnapTrade and clears your session. Otherwise the summary and session expire
          on their own after 7 days.
        </p>
      </Section>
    </main>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-10 flex flex-col gap-3 leading-relaxed text-paper/90">
      <h2 className="font-display text-2xl font-black tracking-tight text-paper">{title}</h2>
      {children}
    </section>
  );
}
