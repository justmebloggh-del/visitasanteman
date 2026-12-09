import { EnquiryForm } from "@/components/forms/EnquiryForm";
import { heritageInterests } from "@/config/travel-help";

/** Enquiry box on the homecoming and heritage pages. Messages arrive in Admin, Enquiries, headed with the chosen interest. */
export function HeritageEnquiry() {
  return (
    <section id="enquire" aria-labelledby="enquire-h" className="mt-10 scroll-mt-24 rounded-2xl border border-line bg-white p-5 sm:p-6">
      <h2 id="enquire-h" className="font-serif text-2xl font-semibold text-forest">Plan a heritage or homecoming visit</h2>
      <p className="mb-5 mt-1 text-sm text-muted">Tell us what you hope to do and when. This is an enquiry, not a booking.</p>
      <EnquiryForm kind="experience" lockKind showDates interests={heritageInterests} />
    </section>
  );
}
