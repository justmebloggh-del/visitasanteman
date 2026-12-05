import Link from "next/link";
import { createClient } from "@/lib/supabase/server";

interface Day { day: string; visitors: number; page_views: number; mobile_visitors: number }
const num = (v: unknown) => Number(v ?? 0);
const label = (iso: string) => new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" });

/** Visitors per day from the site's own anonymous counter. Staff only (the database returns nothing to anyone else). */
export async function getVisitDays(days: number): Promise<{ rows: Day[]; ok: boolean }> {
  const sb = await createClient();
  const { data, error } = await sb.rpc("site_visits_daily", { p_days: days });
  if (error) return { rows: [], ok: false };
  return { ok: true, rows: (data ?? []).map((r: Record<string, unknown>) => ({ day: String(r.day), visitors: num(r.visitors), page_views: num(r.page_views), mobile_visitors: num(r.mobile_visitors) })) };
}

/** Today, yesterday and last-7-days cards for the dashboard. */
export async function VisitorSummary() {
  const { rows, ok } = await getVisitDays(7);
  if (!ok) return null;
  const today = rows[0]?.visitors ?? 0, yesterday = rows[1]?.visitors ?? 0;
  const week = rows.reduce((a, r) => a + r.visitors, 0);
  const cards: [string, number, string][] = [
    ["Visitors today", today, `${rows[0]?.page_views ?? 0} page views`],
    ["Visitors yesterday", yesterday, `${rows[1]?.page_views ?? 0} page views`],
    ["Visitors, last 7 days", week, "daily visitors added up"],
  ];
  return (
    <section aria-label="Website visitors" className="mb-6">
      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {cards.map(([l, v, sub]) => (
          <li key={l} className="rounded-2xl border border-line bg-white p-5"><p className="text-3xl font-semibold text-forest">{v.toLocaleString("en-GB")}</p><p className="mt-1 text-sm text-muted">{l}</p><p className="text-xs text-muted">{sub}</p></li>
        ))}
      </ul>
      <Link href="/admin/analytics" className="mt-2 inline-block text-sm text-lake-dark underline underline-offset-2 hover:no-underline">Daily visitors and top pages</Link>
    </section>
  );
}

/** Full report for the Analytics page: bar chart, daily table, top pages and sources. */
export async function VisitorReport({ days = 30 }: { days?: number }) {
  const sb = await createClient();
  const [{ rows, ok }, pages, sources] = await Promise.all([
    getVisitDays(days),
    sb.rpc("site_visits_top_pages", { p_days: 7, p_limit: 10 }),
    sb.rpc("site_visits_top_sources", { p_days: 7, p_limit: 8 }),
  ]);
  if (!ok) return <p className="rounded-2xl border border-line bg-white p-5 text-sm text-muted">The visitor counter is not available yet. Apply the latest database migration (site_visits) and reload.</p>;
  const max = Math.max(1, ...rows.map((r) => r.visitors));
  const chrono = [...rows].reverse();
  const total = rows.reduce((a, r) => a + r.visitors, 0);
  return (
    <section className="rounded-2xl border border-line bg-white p-5" aria-labelledby="visitors-h">
      <h2 id="visitors-h" className="font-serif text-lg font-semibold text-forest">Daily visitors, last {days} days</h2>
      <p className="mb-4 text-sm text-muted">Each person is counted once per day (no cookies, no personal data). {total.toLocaleString("en-GB")} daily visits in this period. Totals over several days add each day&rsquo;s visitors, so someone who returns on another day is counted again.</p>
      <div className="flex h-36 items-end gap-0.5" role="img" aria-label={`Bar chart of daily visitors, highest ${max}`}>
        {chrono.map((r) => <div key={r.day} title={`${label(r.day)}: ${r.visitors} visitors`} className="min-h-px flex-1 rounded-t bg-forest/80" style={{ height: `${(r.visitors / max) * 100}%` }} />)}
      </div>
      <div className="mt-5 max-h-96 overflow-auto">
        <table className="w-full text-left text-sm">
          <thead className="sticky top-0 bg-white text-xs uppercase tracking-wide text-muted"><tr><th className="py-2 pr-3">Day</th><th className="py-2 pr-3 text-right">Visitors</th><th className="py-2 pr-3 text-right">Page views</th><th className="py-2 text-right">On phones and tablets</th></tr></thead>
          <tbody className="divide-y divide-line">
            {rows.map((r) => <tr key={r.day}><td className="py-2 pr-3">{label(r.day)}</td><td className="py-2 pr-3 text-right font-semibold">{r.visitors}</td><td className="py-2 pr-3 text-right">{r.page_views}</td><td className="py-2 text-right">{r.mobile_visitors}</td></tr>)}
          </tbody>
        </table>
      </div>
      <div className="mt-6 grid gap-6 md:grid-cols-2">
        <div>
          <h3 className="mb-2 font-semibold text-forest">Top pages, last 7 days</h3>
          {(pages.data ?? []).length === 0 ? <p className="text-sm text-muted">No visits recorded yet.</p> : (
            <ul className="space-y-1.5 text-sm">{(pages.data as { path: string; visitors: number; page_views: number }[]).map((p) => <li key={p.path} className="flex justify-between gap-3"><span className="truncate">{p.path}</span><strong>{num(p.page_views)}</strong></li>)}</ul>
          )}
        </div>
        <div>
          <h3 className="mb-2 font-semibold text-forest">Where visitors came from, last 7 days</h3>
          {(sources.data ?? []).length === 0 ? <p className="text-sm text-muted">No referring sites yet (direct visits are not listed).</p> : (
            <ul className="space-y-1.5 text-sm">{(sources.data as { source: string; visitors: number }[]).map((s) => <li key={s.source} className="flex justify-between gap-3"><span className="truncate">{s.source}</span><strong>{num(s.visitors)}</strong></li>)}</ul>
          )}
        </div>
      </div>
    </section>
  );
}
