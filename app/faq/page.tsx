import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/layout/blocks";
import { buildMetadata, JsonLd } from "@/components/layout/seo";
import { Container } from "@/components/ui";
import { faqs } from "@/config/travel-help";

export const metadata: Metadata = buildMetadata({ title: "Common questions", description: "Answers to common questions about visiting Asanteman: when to go, Akwasidae, ceremonies, getting to Kumasi, visas and money.", path: "/faq" });

export default function Page() {
  return (
    <>
      <PageHeader title="Common questions" intro="Quick answers for planning a visit to Asanteman." crumbs={[{ label: "Common questions" }]} />
      <JsonLd data={{ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) }} />
      <Container className="max-w-3xl py-10">
        <div className="space-y-3">
          {faqs.map((f) => (
            <details key={f.q} className="rounded-2xl border border-line bg-white p-5">
              <summary className="cursor-pointer font-semibold text-forest">{f.q}</summary>
              <p className="mt-3 text-sm">{f.a}</p>
              {f.link && <p className="mt-2 text-sm"><Link href={f.link.href} className="text-lake-dark underline underline-offset-2 hover:no-underline">{f.link.label}</Link></p>}
            </details>
          ))}
        </div>
        <p className="mt-8 text-sm text-muted">Still unsure? <Link href="/contact" className="underline">Contact us</Link> or read the <Link href="/travel-tips" className="underline">travel tips</Link>.</p>
      </Container>
    </>
  );
}
