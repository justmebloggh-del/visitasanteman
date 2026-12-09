import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/layout/blocks";
import { buildMetadata } from "@/components/layout/seo";
import { Container } from "@/components/ui";
import { travelTips } from "@/config/travel-help";

export const metadata: Metadata = buildMetadata({ title: "Travel tips", description: "Practical tips for visiting Asanteman: getting here, climate, entry, health, money, etiquette, shopping and more.", path: "/travel-tips" });

export default function Page() {
  return (
    <>
      <PageHeader title="Travel tips" intro="Short practical points for visiting Asanteman. Rules and prices change, so confirm anything important with the official source." crumbs={[{ label: "Travel tips" }]} />
      <Container className="py-10">
        <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {travelTips.map((t) => (
            <li key={t.id} id={t.id} className="flex flex-col rounded-2xl border border-line bg-white p-6">
              <h2 className="font-serif text-xl font-semibold text-forest">{t.title}</h2>
              <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm">{t.points.map((p) => <li key={p}>{p}</li>)}</ul>
              <p className="mt-auto flex flex-wrap gap-x-4 gap-y-1 pt-4 text-sm">{t.links.map((l) => <Link key={l.href} href={l.href} className="text-lake-dark underline underline-offset-2 hover:no-underline">{l.label}</Link>)}</p>
            </li>
          ))}
        </ul>
        <p className="mt-8 text-sm text-muted">Entry, health and currency points follow UK government advice for Ghana, written for British citizens: <a href="https://www.gov.uk/foreign-travel-advice/ghana" className="underline" target="_blank" rel="noopener noreferrer">GOV.UK travel advice</a>. Check your own government&apos;s advice. More questions? See <Link href="/faq" className="underline">common questions</Link>.</p>
      </Container>
    </>
  );
}
