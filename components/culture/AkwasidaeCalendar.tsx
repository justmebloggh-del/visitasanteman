import { akwasidae2027 } from "@/config/akwasidae";

const fmt = new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

/** The nine Akwasidae of 2027, with the next one marked. Server component; the date is read when the page is built or refreshed. */
export function AkwasidaeCalendar({ heading = "Akwasidae dates in 2027" }: { heading?: string }) {
  const today = new Date().toISOString().slice(0, 10);
  const next = akwasidae2027.find((d) => d.date >= today)?.date;
  return (
    <section aria-labelledby="akwasidae-2027" className="rounded-2xl border border-line bg-white p-5 sm:p-6">
      <h2 id="akwasidae-2027" className="font-serif text-2xl font-semibold text-forest">{heading}</h2>
      <p className="mt-2 text-muted">Akwasidae is held every sixth Sunday, so there are nine in 2027. Each date below carries the name of an Adinkra symbol.</p>
      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[20rem] text-left text-sm sm:text-base">
          <caption className="sr-only">Akwasidae dates and Adinkra symbols, 2027</caption>
          <thead className="text-xs uppercase tracking-wide text-muted">
            <tr><th scope="col" className="py-2 pr-3 font-medium">No.</th><th scope="col" className="py-2 pr-3 font-medium">Date</th><th scope="col" className="py-2 font-medium">Adinkra symbol</th></tr>
          </thead>
          <tbody>
            {akwasidae2027.map((d, i) => (
              <tr key={d.date} className={`border-t border-line ${d.date === next ? "bg-gold/15 font-medium" : ""}`}>
                <td className="py-2.5 pr-3 tabular-nums">{i + 1}</td>
                <td className="py-2.5 pr-3"><time dateTime={d.date}>{fmt.format(new Date(`${d.date}T00:00:00Z`))}</time>{d.date === next && <span className="ml-2 rounded-full bg-gold px-2 py-0.5 text-xs font-semibold text-forest-dark">Next</span>}</td>
                <td className="py-2.5">{d.symbol}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-4 text-sm text-muted">Source: the “Akwasidae Dates 2027” calendar by Adinkra Alphabet. Traditional dates are announced by Manhyia Palace, so confirm with them before you travel. Parts of the ceremony may not be open to visitors.</p>
    </section>
  );
}
