/**
 * Travel tips and common questions. Every practical statement here repeats what the site's travel pages already say (with their
 * sources). Do not add fees, hours, dress rules or health advice from memory: put them in only with a source.
 */
type Link = { href: string; label: string };
export interface Tip { id: string; title: string; points: string[]; links: Link[] }

export const travelTips: Tip[] = [
  { id: "getting-here", title: "Getting here and around",
    points: ["Kumasi is about 200 km from Accra and is served by Prempeh I International Airport.", "Taxis and ride-hailing apps are the simplest way to move between sights in Kumasi. Agree a taxi fare before the trip.", "Allow extra time on market days and at rush hour."],
    links: [{ href: "/getting-around", label: "Getting around" }, { href: "/transport", label: "Transport services" }] },
  { id: "climate", title: "Climate and when to go",
    points: ["It is warm all year.", "The main rainy season runs from March to July, and a shorter one from September to November.", "Some roads are harder after heavy rain."],
    links: [{ href: "/culture/calendar", label: "Cultural calendar" }, { href: "/travel-information", label: "Travel information" }] },
  { id: "entry", title: "Visas and entry",
    points: ["Entry rules depend on your nationality and can change at short notice.", "Confirm them with the Ghana Immigration Service or a Ghana embassy or high commission before you book."],
    links: [{ href: "/visa-and-entry", label: "Visa and entry" }] },
  { id: "health", title: "Health and safety",
    points: ["Check the vaccination rules, including proof of yellow fever vaccination, before you travel.", "Ask a doctor or travel clinic about vaccinations and malaria prevention.", "Take out travel insurance that covers medical care, and keep copies of your passport and documents."],
    links: [{ href: "/visa-and-entry", label: "Entry and health rules" }] },
  { id: "money", title: "Money",
    points: ["Carry some cash in cedis for markets and taxis.", "Declare hard currency on arrival. Undeclared large sums may be confiscated."],
    links: [{ href: "/visa-and-entry", label: "Currency rules" }] },
  { id: "etiquette", title: "Etiquette and photography",
    points: ["Ask permission before photographing people, shrines and ceremonies.", "Follow the dress and conduct guidance given by palaces, museums and your guide.", "Customs differ between places and families, so ask your host about greetings and dress."],
    links: [{ href: "/culture/traditions", label: "Traditions" }, { href: "/manhyia", label: "Manhyia Palace" }] },
  { id: "stay", title: "Where to stay",
    points: ["Choose a base near what you most want to see, and confirm prices and facilities with the provider."],
    links: [{ href: "/accommodation", label: "Where to stay" }] },
  { id: "food", title: "Food and dining",
    points: ["Browse places to eat and read about the region's food."],
    links: [{ href: "/restaurants", label: "Food and dining" }, { href: "/culture/food", label: "Food culture" }] },
  { id: "shopping", title: "Shopping and crafts",
    points: ["Bonwire is known for kente weaving, Ntonso for Adinkra cloth and Ahwiaa for wood carving.", "Haggling is a normal part of shopping at Kejetia Market."],
    links: [{ href: "/culture/crafts", label: "Crafts" }, { href: "/markets", label: "Markets" }] },
  { id: "business", title: "Business in Asanteman",
    points: ["Find local businesses, investment opportunities and jobs."],
    links: [{ href: "/business-directory", label: "Business directory" }, { href: "/investment", label: "Investment" }, { href: "/jobs", label: "Jobs" }] },
];

export interface Faq { q: string; a: string; link?: Link }

export const faqs: Faq[] = [
  { q: "When is the best time to visit?", a: "It is warm all year. The main rainy season is March to July and a shorter one is September to November. If you want to see a royal ceremony, plan around the Akwasidae dates.", link: { href: "/culture/calendar", label: "Cultural calendar" } },
  { q: "What is Akwasidae, and when is it?", a: "Akwasidae is a Sunday observance that remembers the ancestors, held about every six weeks. The 2027 dates are listed on our Manhyia Palace page. Confirm a date with the palace or your tour operator before you travel for it.", link: { href: "/manhyia", label: "Manhyia Palace and 2027 dates" } },
  { q: "Can visitors attend ceremonies?", a: "Not every ceremony is open to the public. Visitor access, dress and photography rules are set by the palace or organisers, not by this site, so check with them first.", link: { href: "/culture/ceremonies", label: "Ceremonies and festivals" } },
  { q: "What should I wear, and may I take photographs?", a: "Follow the dress and conduct guidance of the palace, museum or host you are visiting. Always ask permission before photographing people, shrines or ceremonies." },
  { q: "How do I get to Kumasi?", a: "You can fly into Prempeh I International Airport or travel by road from Accra, about 200 km away. Check current timetables and fares with the airline or coach company.", link: { href: "/getting-around", label: "Getting around" } },
  { q: "Do I need a visa or vaccinations?", a: "It depends on your nationality, and rules change. Read our entry notes, then confirm with an official source before booking. VisitAsanteman cannot issue visas.", link: { href: "/visa-and-entry", label: "Visa and entry" } },
  { q: "What money should I carry?", a: "Carry some cash in cedis for markets and taxis, and declare hard currency when you arrive." },
  { q: "I want to trace family roots or visit as a returning member of the diaspora. Where do I start?", a: "Send us a heritage travel enquiry saying what you hope to do. We cannot promise family or genealogy results.", link: { href: "/international/heritage-travel#enquire", label: "Heritage travel enquiry" } },
  { q: "Can I book through VisitAsanteman?", a: "You can send enquiries and booking requests. A request is not a confirmed booking until the provider confirms availability and price.", link: { href: "/contact", label: "Contact us" } },
];

export const heritageInterests = ["Heritage and roots visit", "Family or group visit", "Festival or ceremony visit", "Airport transfer and transport", "Custom itinerary", "Something else"] as const;
