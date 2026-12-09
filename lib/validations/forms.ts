import { z } from "zod";

const text = (max: number) => z.string().trim().max(max);

export const enquirySchema = z.object({
  kind: z.enum([
    "general", "accommodation", "experience", "table_reservation", "investment", "partnership", "business_listing",
  ]),
  name: text(120).min(1, "Please enter your name"),
  email: z.string().trim().toLowerCase().email("Enter a valid email address").max(254),
  phone: text(40).optional().or(z.literal("")),
  message: text(4000).min(10, "Please write a short message (at least 10 characters)"),
  listing_id: z.string().uuid().optional().or(z.literal("")),
  experience_id: z.string().uuid().optional().or(z.literal("")),
  investment_id: z.string().uuid().optional().or(z.literal("")),
  organisation: text(150).optional().or(z.literal("")),
  interest: text(80).optional().or(z.literal("")),   // heritage and homecoming enquiries
  // Optional request details (dates, guests). Kept in a JSON column.
  date_from: text(10).optional().or(z.literal("")),
  date_to: text(10).optional().or(z.literal("")),
  guests: z.coerce.number().int().min(1).max(500).optional().or(z.literal("")),
  website: text(200).optional(), // honeypot: real users leave this empty
});

export const newsletterSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email address").max(254),
  website: text(200).optional(), // honeypot
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email address"),
  password: z.string().min(1, "Enter your password"),
});

export const registerSchema = z.object({
  full_name: text(120).min(2, "Enter your full name"),
  email: z.string().trim().toLowerCase().email("Enter a valid email address"),
  password: z.string().min(10, "Use at least 10 characters").max(72),
});

export const forgotSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email address"),
});

export const resetSchema = z.object({
  password: z.string().min(10, "Use at least 10 characters").max(72),
});

export type FormState = { ok?: boolean; message?: string; errors?: Record<string, string> };

export function zodErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    if (!out[key]) out[key] = issue.message;
  }
  return out;
}

export const nominationSchema = z.object({
  programme_id: z.string().uuid(),
  category: text(150).min(1, "Choose a category"),
  nominee_name: text(150).min(1, "Enter the nominee's name"),
  nominee_organisation: text(150).optional().or(z.literal("")),
  nominee_location: text(150).optional().or(z.literal("")),
  reason: text(3000).min(30, "Please explain the nomination in at least 30 characters"),
  supporting_url: text(500).url("Enter a full web address, starting with https://").optional().or(z.literal("")),
  nominator_name: text(120).min(1, "Please enter your name"),
  nominator_email: z.string().trim().toLowerCase().email("Enter a valid email address").max(254),
  nominator_phone: text(40).optional().or(z.literal("")),
  website: text(200).optional(), // honeypot
});

export const eventRegistrationSchema = z.object({
  event_id: z.string().uuid(),
  name: text(120).min(1, "Please enter your name"),
  email: z.string().trim().toLowerCase().email("Enter a valid email address").max(254),
  phone: text(40).optional().or(z.literal("")),
  guests: z.coerce.number().int().min(1, "At least 1").max(10, "Up to 10 places per registration"),
  notes: text(500).optional().or(z.literal("")),
  website: text(200).optional(), // honeypot
});
